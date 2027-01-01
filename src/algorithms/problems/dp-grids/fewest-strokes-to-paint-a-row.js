const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const from = (a, b) => upTo(b - a + 1).map((i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const boards = (a, b) => (a === b ? `board ${a}` : `boards ${a} to ${b}`)
// fewest[i][j]: strokes for boards i to j. joins[i][j]: the later board of the same colour that is reached by the first stroke, or -1
const solve = (fence) => {
  const n = fence.length, fewest = upTo(n + 1).map(() => Array(n).fill(0)), joins = upTo(n).map(() => Array(n).fill(-1))
  for (let i = n - 1; i >= 0; i--) for (let j = i; j < n; j++) {
    fewest[i][j] = 1 + fewest[i + 1][j]
    for (let k = i + 1; k <= j; k++) if (fence[k] === fence[i] && fewest[i + 1][k - 1] + fewest[k][j] < fewest[i][j]) { fewest[i][j] = fewest[i + 1][k - 1] + fewest[k][j]; joins[i][j] = k }
  }
  return { fewest, joins }
}
// The strokes for boards i to j in a right order: the one for board i comes first, all others go over it
const strokesOf = (joins, i, j) => {
  if (i > j) return []
  const k = joins[i][j]
  if (k < 0) return [[i, i], ...strokesOf(joins, i + 1, j)]
  const [[, end], ...rest] = strokesOf(joins, k, j)
  return [[i, end], ...rest, ...strokesOf(joins, i + 1, k - 1)]
}
// One line for each stroke: how the fence looks after it
const layersOf = (fence, strokes, lines) => {
  const now = [...fence].map(() => ''), rows = [], pair = []
  strokes.forEach(([a, b], s) => { for (const c of from(a, b)) { now[c] = fence[a]; pair.push([s, c]) } rows.push([...now]) })
  while (rows.length < lines) rows.push([...fence].map(() => ''))
  return { rows, top: upTo(fence.length), left: rows.map((_, s) => (s < strokes.length ? s + 1 : '')), tone: { pair } }
}
const LAYERS = { type: 'grid', label: 'the fence after stroke 1, 2, 3 …' }
const FENCE = { type: 'row', label: 'the finished fence' }
const TABLE = { type: 'grid', label: 'fewest from board (down) to board (across)' }
// All ways for the first board of a piece, in words: [[stroke ends where it can go on, strokes]]
const waysOf = (fence, fewest, i, j) => [[i, 1 + fewest[i + 1][j]], ...from(i + 1, j).filter((k) => fence[k] === fence[i]).map((k) => [k, fewest[i + 1][k - 1] + fewest[k][j]])]
const told = (fence, fewest, i, j) => waysOf(fence, fewest, i, j).slice(0, 3).map(([k, sum]) => (k === i ? `${fence[i]} for itself: 1 + ${fewest[i + 1][j]} = ${sum}` : `${fence[i]} shared with board ${k}: ${fewest[i + 1][k - 1]} + ${fewest[k][j]} = ${sum}`)).join('. ')

export default {
  rank: 20019,
  title: 'Fewest strokes to paint a row',
  also: ['strange printer', 'painting a fence with a wide roller', 'fewest turns to print a text'],
  known: ['interval dynamic programming'],
  level: 'hard',
  sections: ['strings'],
  parts: { 'dp-grids': 'matrix-chain-and-egg-drop' },
  tags: ['dynamic programming', 'memoization', 'recursion'],
  topics: [],
  about: 'One stroke of a roller paints neighbouring boards in one colour, over what was there. Find the fewest strokes for a given fence.',

  task: [
    'A fence of wooden boards gets a pattern of colours. `fence` says how it has to look in the end: one small letter for each board, such as `r` for red or `b` for blue.',
    'You paint with a wide roller. One stroke gives any number of neighbouring boards the same colour. It may go over boards that are painted already, and then only the new colour is seen there.',
    'Return the fewest strokes with which the fence can get its pattern.',
  ],
  call: {
    name: 'fewestStrokes',
    takes: { fence: { type: 'string', label: 'Colours of the boards', least: 1, upTo: 150, most: 6, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { fence: 'rbgrgb' }, out: 4, why: 'The first board gets r. Then b goes over all the others, g over the middle three of them, and r over the one in their middle. Board by board it would be 6.' },
    { in: { fence: 'rbrgr' }, out: 3, why: 'One long stroke of r over all five boards, then b on the second and g on the fourth. The first stroke is seen in three places.' },
    { in: { fence: 'yyyy' }, out: 1, why: 'Boards of the same colour side by side need a single stroke.' },
  ],
  limits: [
    { is: '1 to 150 boards', so: 'Trying everything is hopeless for 150 boards. But a fence of 150 boards has only 11,325 different pieces.' },
    { is: 'Small letters from `a` to `z`', so: 'There are at most 26 colours, so with 150 boards many of them come back.', met: ({ fence }) => new Set(fence).size > 20 },
  ],
  hints: [
    'Some stroke gives the first board its colour. You may always make it the very first stroke. Why does that do no harm?',
    'The stroke for the first board can end there, or go on to a later board that has the same colour. What is left to be painted in each case?',
    'If it goes on to board k, then the boards between are painted over it, and that is a question of its own. From board k on you have the same question again. Which pieces of the fence do you need?',
  ],
  asks: {
    views: { layers: LAYERS },
    *steps({ fence }) {
      const draw = (say, strokes, tone = {}) => { const layers = layersOf(fence, strokes, 6); return { say, layers: { ...layers, tone: { ...layers.tone, ...tone } } } }
      yield draw('Each line is the fence after one more stroke. With a stroke for each board you need 6.', from(0, 5).map((i) => [i, i]))
      yield draw('Start again. The r on the first board gets a stroke of its own.', [[0, 0]])
      yield draw('Now b goes over all the other boards at once. In the end it is seen at both ends of this piece.', [[0, 0], [1, 5]])
      yield draw('The next stroke goes over the middle of it with g.', [[0, 0], [1, 5], [2, 4]])
      yield draw('And r over the middle of that. The fence is done. Return 4.', [[0, 0], [1, 5], [2, 4], [3, 3]], { good: from(0, 5).map((c) => [3, c]) })
    },
  },
  hidden: [
    { name: 'A single board', in: { fence: 'k' }, breaks: 'A loop over pairs of boards that never runs. One board still needs one stroke.' },
    { name: 'Two colours in turn', in: { fence: 'ovov' }, breaks: 'Counting the colours. Two strokes can show one long block inside another one, but not four blocks.', catches: ['Counts the colours', 'Counts the blocks'] },
    { name: 'Wide blocks', in: { fence: 'mmppmm' }, breaks: 'Counting the blocks of equal colours. The m goes under the p and is seen on both sides, so 2 strokes do for 3 blocks.', catches: ['Counts the blocks'] },
    { name: 'One colour, all boards', in: { fence: 'eeeee' }, breaks: 'Letting a stroke serve two boards at most. Here one stroke is seen on all five.', catches: ['Lets a stroke serve only two boards'] },
    { name: 'One colour seen four times', in: { fence: 'sasisos' }, breaks: 'Joining the boards in pairs. One stroke of s is seen on four boards, and two pairs would need two.', catches: ['Lets a stroke serve only two boards'] },
    { name: 'The frequent colour inside', in: { fence: 'htmtmth' }, breaks: 'Painting the most frequent colour first. The t comes three times, but the h has to go under everything.', catches: ['Paints the most frequent colour first'] },
    { name: 'Two colours that cross', in: { fence: 'lifelf' }, breaks: 'Letting the first board share its stroke whenever it can. The l twice and the f twice are in each other’s way, so only one pair is joined.' },
    { name: 'Better not to share', in: { fence: 'winkwni' }, breaks: 'Going on to the next board of the same colour in any case. The w in the middle cuts both other pairs apart.', catches: ['Shares with the next equal board every time'] },
    { name: 'Largest size, two colours in turn', size: 150, make: (r, n) => ({ fence: upTo(n).map((i) => 'dz'[i % 2]).join('') }), want: () => 76, breaks: 'Asking for the same pieces again and again. One long stroke and 75 short ones are enough.', catches: ['every-way-for-the-first-board', 'Counts the blocks'] },
    { name: 'Largest size, one colour', size: 150, make: (r, n) => ({ fence: 'q'.repeat(n) }), want: () => 1, breaks: 'A recursion without memory. Every board can share with every later one, which gives the most branches of all.', catches: ['every-way-for-the-first-board', 'Lets a stroke serve only two boards'] },
    { name: 'Largest size, all 26 colours', size: 150, make: 'random', breaks: 'A rule that picks one colour and paints it first. With so many colours that cross each other, no such rule holds.', catches: ['Paints the most frequent colour first', 'Shares with the next equal board every time', 'every-way-for-the-first-board'] },
  ],
  random: (r, n) => ({ fence: r.word(n ?? r.int(1, 6), n ? 'abcdefghijklmnopqrstuvwxyz' : 'rbgy'.slice(0, r.int(1, 4))) }),
  worst: (n) => ({ fence: upTo(n).map((i) => 'abac'[i % 4]).join('') }),

  approaches: [
    {
      id: 'every-way-for-the-first-board',
      name: 'Every way for the first board',
      time: 'O(3ⁿ)', space: 'O(n²)',
      cost: 'n is the number of boards. In the worst case, a fence in one colour, every further board makes three times as many calls. With 20 boards that is more than a thousand million.',
      idea: [
        'Look only at the first board. Its stroke can be the very first one, because whatever follows may go over it.',
        'Either this stroke is made for this board alone, and the rest of the fence is painted without it. Or it goes on to a later board of the same colour. Then the boards between are painted over it, and the rest of the fence begins at that later board.',
        'Try all of these and keep the smallest number.',
      ],
      right: 'The stroke seen on the first board is seen nowhere else or also on some later board. In the second case look at the next board where it is seen. The boards between show other strokes, and these never have to reach beyond the two boards. So both parts are counted on their own, and the stroke itself is counted in the part that begins at the later board.',
      use: 'For up to about 15 boards. It is already the formula for the last way, only without a memory.',
      views: { fence: FENCE, layers: LAYERS },
      *steps({ fence }) {
        const n = fence.length, { fewest, joins } = solve(fence), lines = fewest[0][n - 1], seen = new Set()
        let calls = 0
        const draw = (at, say, i, j, strokes, good = []) => ({ at, say, vars: { calls }, fence: { cells: fence, tone: { good, gone: upTo(n).filter((c) => c < i || c > j) } }, layers: layersOf(fence, strokes, lines) })
        yield draw('alone', `Ask for the whole fence. The boards are counted from 0, so begin with ${fence[0]} on board 0.`, 0, n - 1, [], [0])
        function* ask(i, j) {
          calls++
          if (i > j) return
          yield* ask(i + 1, j)
          for (const k of from(i + 1, j)) if (fence[k] === fence[i]) { yield* ask(i + 1, k - 1); yield* ask(k, j) }
          if (j - i < 2 && n > 2 || seen.has(`${i},${j}`)) return
          seen.add(`${i},${j}`)
          const many = waysOf(fence, fewest, i, j).length, shared = many > 1
          yield draw(['alone', ...(shared ? ['share'] : []), 'answer'], `Boards ${i} to ${j}. ${told(fence, fewest, i, j)}. ${shared ? 'Fewest' : 'No other way'}: ${fewest[i][j]}.`.replace('. No other way: ', ', and there is no other way. Take '), i, j, strokesOf(joins, i, j), [i, ...(joins[i][j] < 0 ? [] : [joins[i][j]])])
        }
        yield* ask(0, n - 1)
        const answer = fewest[0][n - 1]
        yield draw('answer', `The whole fence needs ${answer} ${answer === 1 ? 'stroke' : 'strokes'}. That took ${calls} calls for only ${n * (n + 1) / 2} different ${n === 1 ? 'piece' : 'pieces'}.`, 0, n - 1, strokesOf(joins, 0, n - 1))
        return answer
      },
      code: {
        python: `
def fewest_strokes(fence):
    if not fence:
        return 0
    fewest = 1 + fewest_strokes(fence[1:])                 #@ alone
    for k in range(1, len(fence)):
        if fence[k] == fence[0]:
            strokes = fewest_strokes(fence[1:k]) + fewest_strokes(fence[k:])   #@ share
            fewest = min(fewest, strokes)                  #@ share
    return fewest                                          #@ answer
`,
        js: `
function fewestStrokes(fence) {
  if (!fence) return 0;
  let fewest = 1 + fewestStrokes(fence.slice(1));          //@ alone
  for (let k = 1; k < fence.length; k++) {
    if (fence[k] === fence[0]) {
      const strokes = fewestStrokes(fence.slice(1, k)) + fewestStrokes(fence.slice(k));   //@ share
      fewest = Math.min(fewest, strokes);                  //@ share
    }
  }
  return fewest;                                           //@ answer
}
`,
        java: `
class Solution {
  static int fewestStrokes(String fence) {
    if (fence.isEmpty()) return 0;
    int fewest = 1 + fewestStrokes(fence.substring(1));    //@ alone
    for (int k = 1; k < fence.length(); k++) {
      if (fence.charAt(k) == fence.charAt(0)) {
        int between = fewestStrokes(fence.substring(1, k));   //@ share
        fewest = Math.min(fewest, between + fewestStrokes(fence.substring(k)));   //@ share
      }
    }
    return fewest;                                         //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int fewestStrokes(const string& fence) {
  if (fence.empty()) return 0;
  int n = fence.size();
  int fewest = 1 + fewestStrokes(fence.substr(1));         //@ alone
  for (int k = 1; k < n; k++) {
    if (fence[k] == fence[0]) {
      int between = fewestStrokes(fence.substr(1, k - 1));   //@ share
      fewest = min(fewest, between + fewestStrokes(fence.substr(k)));   //@ share
    }
  }
  return fewest;                                           //@ answer
}
`,
      },
    },
    {
      id: 'cut-the-piece-in-two',
      name: 'Cut each piece in two and remember',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are about n² / 2 pieces, and a piece with two different ends is cut at every place. For 150 boards that is about half a million cuts.',
      idea: [
        'Compare the two ends of a piece. If they have the same colour, the last board is free: the stroke for the first board may run under everything up to the end.',
        'If the ends differ, no stroke has to be seen at both of them. So there is a place between two boards that no stroke needs to cross. Cut there, paint both parts on their own, and try every place for the cut.',
        'The same pieces come back again and again, so write each answer down.',
      ],
      right: 'With equal ends the piece needs at least as many strokes as without its last board, and with the long first stroke it needs no more. With different ends look at the stroke seen on the first board and at the last board where it is seen. Right behind that board no stroke has to cross, and this is one of the cuts that are tried.',
      use: 'When you want a formula without special cases for the colours in the middle. It does more work than the next way.',
      views: { fence: FENCE, known: TABLE },
      *steps({ fence }) {
        const n = fence.length, { fewest } = solve(fence), known = upTo(n).map(() => Array(n).fill(''))
        let count = 0
        const draw = (at, say, i, j, good, tone = {}) => ({ at, say, vars: { 'pieces known': count }, fence: { cells: fence, tone: { ...good, gone: upTo(n).filter((c) => c < i || c > j) } }, known: { rows: known, top: upTo(n), left: upTo(n), tone } })
        yield draw('start', `Counted from 0, the fence has boards 0 to ${n - 1}. Ask for all of them. Every piece with one board needs one stroke.`, 0, n - 1, {})
        function* ask(i, j) {
          if (known[i][j] !== '') return
          if (i === j) { known[i][j] = 1; count++; return }
          if (fence[i] === fence[j]) {
            yield* ask(i, j - 1)
            known[i][j] = known[i][j - 1]; count++
            yield draw(['ends', 'store'], `Boards ${i} to ${j}: ${fence[i]} at both ends. The last board costs nothing, so ${known[i][j]} as for ${boards(i, j - 1)}.`, i, j, { good: [i, j] }, { good: [[i, j]], pair: [[i, j - 1]] })
            return
          }
          for (const k of from(i, j - 1)) { yield* ask(i, k); yield* ask(k + 1, j) }
          const k = from(i, j - 1).find((x) => known[i][x] + known[x + 1][j] === fewest[i][j])
          known[i][j] = fewest[i][j]; count++
          yield draw(['cut', 'store'], `Boards ${i} to ${j}: ${fence[i]} and ${fence[j]} differ. ${j - i === 1 ? 'There is one cut' : `The best of ${j - i} cuts is behind board ${k}`}: ${known[i][k]} + ${known[k + 1][j]} = ${known[i][j]}.`, i, j, { pair: from(i, k), now: from(k + 1, j) }, { good: [[i, j]], pair: [[i, k]], now: [[k + 1, j]] })
        }
        yield* ask(0, n - 1)
        const answer = fewest[0][n - 1]
        yield draw('start', `The whole fence needs ${answer} ${answer === 1 ? 'stroke' : 'strokes'}. ${count} ${count === 1 ? 'piece was' : 'pieces were'} worked out, each one once.`, 0, n - 1, {}, { good: [[0, n - 1]] })
        return answer
      },
      code: {
        python: `
def fewest_strokes(fence):
    known = {}

    def strokes(i, j):
        if i == j:
            return 1
        if (i, j) in known:
            return known[i, j]
        if fence[i] == fence[j]:                           #@ ends
            fewest = strokes(i, j - 1)                     #@ ends
        else:
            fewest = min(strokes(i, k) + strokes(k + 1, j) for k in range(i, j))   #@ cut
        known[i, j] = fewest                               #@ store
        return fewest

    return strokes(0, len(fence) - 1)                      #@ start
`,
        js: `
function fewestStrokes(fence) {
  const n = fence.length;
  const known = Array.from({ length: n }, () => new Array(n).fill(0));
  function strokes(i, j) {
    if (i === j) return 1;
    if (known[i][j]) return known[i][j];
    let fewest = n;
    if (fence[i] === fence[j]) {                           //@ ends
      fewest = strokes(i, j - 1);                          //@ ends
    } else {
      for (let k = i; k < j; k++) {                        //@ cut
        fewest = Math.min(fewest, strokes(i, k) + strokes(k + 1, j));   //@ cut
      }
    }
    known[i][j] = fewest;                                  //@ store
    return fewest;
  }
  return strokes(0, n - 1);                                //@ start
}
`,
        java: `
class Solution {
  static int fewestStrokes(String fence) {
    int n = fence.length();
    return strokes(fence, new int[n][n], 0, n - 1);        //@ start
  }

  static int strokes(String fence, int[][] known, int i, int j) {
    if (i == j) return 1;
    if (known[i][j] > 0) return known[i][j];
    int fewest = fence.length();
    if (fence.charAt(i) == fence.charAt(j)) {              //@ ends
      fewest = strokes(fence, known, i, j - 1);            //@ ends
    } else {
      for (int k = i; k < j; k++) {                        //@ cut
        int both = strokes(fence, known, i, k) + strokes(fence, known, k + 1, j);   //@ cut
        fewest = Math.min(fewest, both);                   //@ cut
      }
    }
    known[i][j] = fewest;                                  //@ store
    return fewest;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int strokes(const string& fence, vector<vector<int>>& known, int i, int j) {
  if (i == j) return 1;
  if (known[i][j] > 0) return known[i][j];
  int fewest = fence.size();
  if (fence[i] == fence[j]) {                              //@ ends
    fewest = strokes(fence, known, i, j - 1);              //@ ends
  } else {
    for (int k = i; k < j; k++) {                          //@ cut
      int both = strokes(fence, known, i, k) + strokes(fence, known, k + 1, j);   //@ cut
      fewest = min(fewest, both);                          //@ cut
    }
  }
  known[i][j] = fewest;                                    //@ store
  return fewest;
}

int fewestStrokes(const string& fence) {
  int n = fence.size();
  vector<vector<int>> known(n, vector<int>(n, 0));
  return strokes(fence, known, 0, n - 1);                  //@ start
}
`,
      },
    },
    {
      id: 'share-the-first-stroke',
      name: 'A table: share the first stroke',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'For each of the n² / 2 pieces only the boards with the colour of its first one are tried. With 26 mixed colours that is a small part of all boards, and with a single colour it is every one of them.',
      idea: [
        'Keep the fewest strokes for every piece from board i to board j in a table. Fill it from the last board backwards, so that all pieces that begin further right are ready.',
        'For a new piece the stroke of board i is either made for itself: 1 plus the piece without board i. Or it is shared with a later board k of the same colour: the boards between them, plus the piece that begins at k.',
      ],
      right: 'The stroke seen on board i is either seen only there, or there is a next board k where it is seen. Both cases are in the formula, and it needs only pieces that begin further right, which are final already. In the shared case the stroke is counted once, in the piece that begins at k. Starting it earlier costs nothing.',
      use: 'The usual answer. It tries a place only where something can be saved.',
      views: { fence: FENCE, fewest: TABLE },
      *steps({ fence }) {
        const n = fence.length, { fewest, joins } = solve(fence), table = upTo(n).map(() => Array(n).fill(''))
        const draw = (at, say, vars, i, j, good, tone = {}) => ({ at, say, vars, fence: { cells: fence, tone: { good, gone: upTo(n).filter((c) => c < i || c > j) } }, fewest: { rows: table, top: upTo(n), left: upTo(n), tone } })
        yield draw('begin', `Begin at the last board, ${fence[n - 1]}, and go left. A piece without boards needs 0 strokes. Boards are counted from 0.`, {}, n - 1, n - 1, [n - 1])
        for (let i = n - 1; i >= 0; i--) for (let j = i; j < n; j++) {
          table[i][j] = fewest[i][j]
          if (i === j) { if (i === n - 1) yield draw('alone', `Board ${i} alone needs 1 stroke, and so does every other piece with one board.`, { i, j }, i, j, [i], { good: [[i, i]] }); continue }
          const k = joins[i][j], ways = waysOf(fence, fewest, i, j), pair = k < 0 ? [[i + 1, j]] : [[i + 1, k - 1], [k, j]].filter(([a, b]) => a <= b)
          yield draw(['alone', ...(ways.length > 1 ? ['share'] : [])], `Boards ${i} to ${j}. ${told(fence, fewest, i, j)}.${ways.length > 1 ? ` Keep ${fewest[i][j]}.` : ` There is no second ${fence[i]}.`}`, { i, j }, i, j, k < 0 ? [i] : [i, k], { good: [[i, j]], pair })
        }
        const plan = strokesOf(joins, 0, n - 1)
        yield draw('end', `The whole fence needs ${fewest[0][n - 1]}. ${plan.length < 7 ? `One way: ${spoken(plan.map(([a, b]) => `${fence[a]} on ${boards(a, b)}`), 'then')}.` : ''}`.trimEnd(), {}, 0, n - 1, [], { good: [[0, n - 1]] })
        return fewest[0][n - 1]
      },
      code: {
        python: `
def fewest_strokes(fence):
    n = len(fence)
    fewest = [[0] * n for _ in range(n + 1)]               #@ begin
    for i in range(n - 1, -1, -1):
        for j in range(i, n):
            strokes = 1 + fewest[i + 1][j]                 #@ alone
            for k in range(i + 1, j + 1):
                if fence[k] == fence[i]:
                    strokes = min(strokes, fewest[i + 1][k - 1] + fewest[k][j])   #@ share
            fewest[i][j] = strokes
    return fewest[0][n - 1]                                #@ end
`,
        js: `
function fewestStrokes(fence) {
  const n = fence.length;
  const fewest = Array.from({ length: n + 1 }, () => new Array(n).fill(0));   //@ begin
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i; j < n; j++) {
      let strokes = 1 + fewest[i + 1][j];                  //@ alone
      for (let k = i + 1; k <= j; k++) {
        if (fence[k] === fence[i]) {
          strokes = Math.min(strokes, fewest[i + 1][k - 1] + fewest[k][j]);   //@ share
        }
      }
      fewest[i][j] = strokes;
    }
  }
  return fewest[0][n - 1];                                 //@ end
}
`,
        java: `
class Solution {
  static int fewestStrokes(String fence) {
    int n = fence.length();
    char[] colour = fence.toCharArray();
    int[][] fewest = new int[n + 1][n];                    //@ begin
    for (int i = n - 1; i >= 0; i--) {
      for (int j = i; j < n; j++) {
        int strokes = 1 + fewest[i + 1][j];                //@ alone
        for (int k = i + 1; k <= j; k++) {
          if (colour[k] == colour[i]) {
            strokes = Math.min(strokes, fewest[i + 1][k - 1] + fewest[k][j]);   //@ share
          }
        }
        fewest[i][j] = strokes;
      }
    }
    return fewest[0][n - 1];                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int fewestStrokes(const string& fence) {
  int n = fence.size();
  vector<vector<int>> fewest(n + 1, vector<int>(n, 0));    //@ begin
  for (int i = n - 1; i >= 0; i--) {
    for (int j = i; j < n; j++) {
      int strokes = 1 + fewest[i + 1][j];                  //@ alone
      for (int k = i + 1; k <= j; k++) {
        if (fence[k] == fence[i]) {
          strokes = min(strokes, fewest[i + 1][k - 1] + fewest[k][j]);   //@ share
        }
      }
      fewest[i][j] = strokes;
    }
  }
  return fewest[0][n - 1];                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the blocks',
      js: `
function fewestStrokes(fence) {
  let blocks = 0;
  for (let i = 0; i < fence.length; i++) if (fence[i] !== fence[i - 1]) blocks++;
  return blocks;
}
`,
    },
    {
      name: 'Counts the colours',
      js: `
function fewestStrokes(fence) {
  return new Set(fence).size;
}
`,
    },
    {
      name: 'Paints the most frequent colour first',
      js: `
function fewestStrokes(fence) {
  const known = new Map();
  const strokes = (piece) => {
    if (!piece) return 0;
    if (known.has(piece)) return known.get(piece);
    const count = {};
    for (const c of piece) count[c] = (count[c] ?? 0) + 1;
    const colour = [...piece].reduce((best, c) => (count[c] > count[best] ? c : best));
    const sum = piece.split(colour).reduce((total, rest) => total + strokes(rest), 1);
    known.set(piece, sum);
    return sum;
  };
  return strokes(fence);
}
`,
    },
    {
      name: 'Shares with the next equal board every time',
      js: `
function fewestStrokes(fence) {
  const known = new Map();
  const strokes = (piece) => {
    if (!piece) return 0;
    if (known.has(piece)) return known.get(piece);
    const k = piece.indexOf(piece[0], 1);
    const sum = k < 0 ? 1 + strokes(piece.slice(1)) : strokes(piece.slice(1, k)) + strokes(piece.slice(k));
    known.set(piece, sum);
    return sum;
  };
  return strokes(fence);
}
`,
    },
    {
      name: 'Lets a stroke serve only two boards',
      js: `
function fewestStrokes(fence) {
  const n = fence.length;
  const fewest = Array.from({ length: n + 2 }, () => new Array(n).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i; j < n; j++) {
      let strokes = 1 + fewest[i + 1][j];
      for (let k = i + 1; k <= j; k++) {
        if (fence[k] === fence[i]) strokes = Math.min(strokes, 1 + fewest[i + 1][k - 1] + (k < j ? fewest[k + 1][j] : 0));
      }
      fewest[i][j] = strokes;
    }
  }
  return fewest[0][n - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'One stroke for each block', text: 'Blocks of the same colour can be parts of one long stroke with other colours painted over it. So the number of blocks is only an upper limit.', wrong: 'Counts the blocks', shows: { fence: 'mmppmm' } },
    { title: 'One stroke for each colour', text: 'This works only if the colours lie inside each other. When two colours take turns, one of them needs more strokes.', wrong: 'Counts the colours', shows: { fence: 'ovov' } },
    { title: 'Choosing one colour by a rule', text: 'The most frequent colour seems to save the most. But its long stroke cuts through other pairs that could have been joined. Which strokes are worth it is known only after trying.', wrong: 'Paints the most frequent colour first', shows: { fence: 'rbgrgb' } },
    { title: 'Sharing in any case', text: 'To share a stroke with the next board of the same colour closes off the boards between. If one of those has a partner further out, that pair is lost.', wrong: 'Shares with the next equal board every time', shows: { fence: 'rbgrgb' } },
    { title: 'Ending the stroke at its partner', text: 'If the first board shares with board k, go on with the piece that begins at k and not with the one behind it. Otherwise a stroke can be seen at two boards at most.', wrong: 'Lets a stroke serve only two boards', shows: { fence: 'rbrgr' } },
  ],
  questions: [
    { q: 'Why may the stroke for the first board come first of all?', a: 'On the first board its colour has to be the last one that was put there. Everywhere else other strokes may go over it, so it does no harm if they come later. Nothing that was painted before it is needed below it.' },
    { q: 'Should I melt equal neighbours into one board first?', a: 'You may, it changes nothing in the answer, because one stroke covers them together. A fence with long blocks becomes much shorter this way. The table does not need it: for neighbours of equal colour the piece between them is empty and costs 0.' },
    { q: 'How do I get the strokes themselves?', a: 'Write down for each piece whether the first stroke was shared and with which board. Then begin with the whole fence. A shared stroke grows to the left, and the boards between are painted after it.' },
    { q: 'Could the fence have some paint on it at the start?', a: 'Then a board that has the right colour already can be left out, and the fence falls into pieces. For a piece the number from above is still right if everything in it is painted. A second, simpler table over the boards chooses where to paint and where not.' },
    { q: 'Is there anything faster than n³?', a: 'In theory a little: the number of partners is smaller than n when there are many colours, and the cubic bound can be lowered slightly with much effort. For a few hundred boards nobody does that.' },
  ],
  related: ['merge-neighbouring-piles', 'order-of-taking-out-for-the-most-points', 'cheapest-order-to-multiply-tables'],
}
