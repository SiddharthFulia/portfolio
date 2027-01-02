const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const lines = (n) => (n === 1 ? '1 line' : `${n} lines`)
const changes = (n) => (n === 1 ? '1 change' : `${n} changes`)
const cut = (w) => (w.length > 6 ? `${w.slice(0, 5)}…` : w)
const keptIn = (signs) => [...signs].filter((s) => s === '=').length
// The signs with their lines, side by side: a removed line stands only on the left, an added one only on the right
const beside = ({ before, after }, signs) => {
  const tone = { kept: [], bad: [], good: [], gone: [] }, rows = []
  let i = 0, j = 0
  ;[...signs].forEach((s, r) => {
    rows.push([s, s === '+' ? '' : cut(before[i++]), s === '-' ? '' : cut(after[j++])])
    if (s === '=') tone.kept.push([r, 1], [r, 2]); else if (s === '-') { tone.bad.push([r, 1]); tone.gone.push([r, 2]) } else { tone.good.push([r, 2]); tone.gone.push([r, 1]) }
  })
  return rows.length ? { rows, top: ['sign', 'before', 'after'], tone } : { rows: [['', '', '']], top: ['sign', 'before', 'after'], tone: { gone: [[0, 0], [0, 1], [0, 2]] } }
}
const DIFF = { type: 'grid', label: 'violet: kept, red: removed, green: added' }
// stay[i][j]: the most lines that can be kept from place i of the old text and place j of the new one
const stayOf = (before, after) => {
  const stay = upTo(before.length + 1).map(() => Array(after.length + 1).fill(0))
  for (let i = before.length - 1; i >= 0; i--) for (let j = after.length - 1; j >= 0; j--) stay[i][j] = before[i] === after[j] ? stay[i + 1][j + 1] + 1 : Math.max(stay[i + 1][j], stay[i][j + 1])
  return stay
}

export default {
  rank: 520,
  title: 'What changed between two texts',
  known: ['diff', "Myers' diff algorithm"],
  also: ['compare two versions of a file', 'line by line comparison', 'shortest edit script'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion', 'greedy'],
  topics: ['dp-lcs'],
  about: 'Two versions of a text are given, line by line. Show which lines were kept, removed and added, with as many kept lines as possible.',

  task: [
    '`before` and `after` are two versions of the same list, one entry for each line. Describe from top to bottom how the first one becomes the second one, with one sign for each line you pass: `=` when the next line of both is the same and was kept, `-` when the next old line was removed, `+` when the next new line was added.',
    'Return the signs as one text. At its end both versions have to be used up. Keep as many lines as possible. If there are several such answers, return any of them.',
  ],
  call: {
    name: 'whatChanged',
    takes: {
      before: { type: 'string[]', label: 'Text before', least: 0, upTo: 500, most: 5 },
      after: { type: 'string[]', label: 'Text after', least: 0, upTo: 500, most: 5 },
    },
    gives: 'string',
    valid: ({ before, after }) => ([...before, ...after].some((x) => !x || x.length > 20) ? 'Every line has 1 to 20 letters.' : undefined),
  },
  examples: [
    { in: { before: ['map', 'tent', 'rope'], after: ['tent', 'lamp', 'rope', 'map'] }, out: '-=+=+', why: 'Remove map, keep tent, add lamp, keep rope, add map. The map could be kept instead, but then only one line would stay, not two.' },
    { in: { before: ['cup', 'cup'], after: ['cup'] }, out: '=-', why: 'One of the two equal lines was removed. It does not matter which one, so `-=` is right too.' },
    { in: { before: ['soap'], after: ['salt', 'soap'] }, out: '+=', why: 'The new line stands above the old one, so its sign has to come first.' },
  ],
  limits: [
    { is: '0 to 500 lines in each text', so: 'A table with a cell for each pair of places has at most 251,001 cells. If only a few lines have changed, most of them are not needed.' },
    { is: 'Every line has 1 to 20 letters', so: 'Comparing two lines counts as one step.', met: ({ before, after }) => [...before, ...after].some((x) => x.length === 20) && [...before, ...after].some((x) => x.length === 1) },
  ],
  hints: [
    'Compare the first two lines. If they are equal, what is the best thing to do? If not, one of two things happened to them.',
    'After that the same question is left for two shorter texts. Both are always an end of the given ones, so there are not many different questions.',
    'First find out only how many lines can be kept for each pair of ends. Then go from the front and let the numbers tell you whether to remove or to add.',
  ],
  // Several answers can be right: the signs have to lead through both texts, and keep as many lines as the known answer.
  same: (got, want, { before, after }) => {
    if (typeof got !== 'string') return false
    let i = 0, j = 0
    for (const s of got) {
      if (s === '=' ? i >= before.length || before[i] !== after[j] : s === '-' ? i >= before.length : s !== '+' || j >= after.length) return false
      if (s !== '+') i++
      if (s !== '-') j++
    }
    return i === before.length && j === after.length && keptIn(got) === keptIn(want)
  },
  asks: {
    views: { lists: { type: 'grid', label: 'the two versions of the list' } },
    *steps(input) {
      const { before, after } = input, plain = { rows: after.map((x, i) => [before[i] ?? '', x]), top: ['before', 'after'] }
      yield { say: 'What to take on a hike: the list before, and the list after somebody has changed it.', lists: plain }
      yield { say: 'Compared line by line, only the ropes stand side by side. The tent looks new, although it is in both lists.', lists: { ...plain, tone: { bad: [0, 1, 3].flatMap((r) => [[r, 0], [r, 1]]), kept: [[2, 0], [2, 1]] } } }
      yield { say: 'With the map out of the way, two lines meet: tent and rope were kept. Red lines were removed, green ones added.', lists: beside(input, '-=+=+') }
      yield { say: 'The map counts as removed at the top and added at the end. A kept line cannot jump over another kept one.', lists: beside(input, '-=+=+') }
      yield { say: 'Keeping the map instead is true as well, but then only 1 line stays and not 2. That is not wanted.', lists: beside(input, '+++=--') }
      yield { say: 'Return -=+=+, the signs from top to bottom.', lists: beside(input, '-=+=+') }
    },
  },
  hidden: [
    { name: 'Both texts are empty', in: { before: [], after: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'All lines are new', in: { before: [], after: ['a', 'b'] }, breaks: 'Code that forgets the lines that are left at the end of a text.', catches: ['Forgets the lines that are left at the end of a text'] },
    { name: 'All lines are gone', in: { before: ['a', 'b'], after: [] }, breaks: 'Code that forgets the lines that are left at the end of a text.', catches: ['Forgets the lines that are left at the end of a text'] },
    { name: 'Nothing has changed', in: { before: ['a', 'b', 'c'], after: ['a', 'b', 'c'] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Nothing in common', in: { before: ['a', 'b'], after: ['c', 'd'] }, breaks: 'Code that forgets the lines that are left at the end of a text.', catches: ['Forgets the lines that are left at the end of a text'] },
    { name: 'Only one of two equal lines can stay', in: { before: ['b', 'c', 'a', 'a'], after: ['a', 'b', 'c'] }, breaks: 'Code that calls a line kept if it stands anywhere in both texts.', catches: ['Compares line 1 with line 1, line 2 with line 2 and so on', 'Calls a line kept if it stands anywhere in both texts', 'Forgets the lines that are left at the end of a text'] },
    { name: 'A line in the middle is gone', in: { before: ['a', 'b', 'c'], after: ['a', 'c'] }, breaks: 'Code that compares line 1 with line 1, line 2 with line 2 and so on.', catches: ['Compares line 1 with line 1, line 2 with line 2 and so on'] },
    { name: 'The first line went to the end', in: { before: ['a', 'b', 'c'], after: ['b', 'c', 'a'] }, breaks: 'Code that keeps every old line that comes again somewhere further down.', catches: ['Compares line 1 with line 1, line 2 with line 2 and so on', 'Keeps every old line that comes again somewhere further down', 'Calls a line kept if it stands anywhere in both texts', 'Forgets the lines that are left at the end of a text'] },
    { name: 'Two lines changed places', in: { before: ['a', 'b'], after: ['b', 'a'] }, breaks: 'Code that calls a line kept if it stands anywhere in both texts.', catches: ['Compares line 1 with line 1, line 2 with line 2 and so on', 'Calls a line kept if it stands anywhere in both texts', 'Forgets the lines that are left at the end of a text'] },
    { name: 'A very long line', in: { before: ['abcdefghijklmnopqrst', 'x'], after: ['x'] }, breaks: 'Code that compares line 1 with line 1, line 2 with line 2 and so on.', catches: ['Compares line 1 with line 1, line 2 with line 2 and so on'] },
    { name: 'Random, size 500', size: 500, make: 'random', breaks: 'Ways that are right but too slow. “Try to remove and to add at each difference” runs out of time here.', catches: ['remove-or-add', 'Compares line 1 with line 1, line 2 with line 2 and so on', 'Keeps every old line that comes again somewhere further down', 'Calls a line kept if it stands anywhere in both texts'] },
    { name: 'Hardest, size 500', size: 500, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try to remove and to add at each difference” runs out of time here.', catches: ['remove-or-add', 'Forgets the lines that are left at the end of a text'] },
  ],
  random: (r, n) => {
    if (!n) { const pool = ['a', 'b', 'c', 'd'].slice(0, r.int(2, 4)); return { before: r.list(r.int(0, 5), () => r.pick(pool)), after: r.list(r.int(0, 5), () => r.pick(pool)) } }
    const name = () => `w${r.int(1, 60)}`, before = r.list(n, name), after = before.flatMap((x) => (r.chance(0.8) ? [x] : r.chance(0.5) ? [] : [name(), name()])).slice(0, n)
    return { before, after }
  },
  worst: (n) => ({ before: upTo(n).map((i) => `a${i}`), after: upTo(n).map((i) => `b${i}`) }),

  approaches: [
    {
      id: 'remove-or-add',
      name: 'Try to remove and to add at each difference',
      time: 'O(2^(n + m))', space: 'O((n + m)²)',
      cost: 'n and m are the numbers of lines. At each difference the work splits into two, and only one text gets one line shorter. Each level keeps its own shorter lists or a first answer, so the space grows with the square.',
      idea: [
        'Compare the two first lines. If they are equal, keep them and go on behind them. If they differ, one of two things happened: the old line was removed, or the new line was added. Try both.',
        'For each possibility work out the best answer for what is left. Of the two answers take the shorter one: a kept line is one sign for two lines, so fewer signs mean more kept lines.',
      ],
      right: 'If the first lines are equal, keeping them is never worse: whatever pairs them with later lines could use this pair instead. If they differ, they cannot be kept as a pair, so at least one of them is removed or added, and it may just as well be named first. So a best answer is among those that are tried.',
      use: 'For very short lists, and to see that all is about pairs of ends. The next way asks for each of these pairs only once.',
      views: { diff: DIFF },
      *steps(input) {
        const { before, after } = input, n = before.length, m = after.length, seen = new Map()
        let tries = 0, top = null, shown = 0, quiet = 0
        const told = (signs) => `${lines(keptIn(signs))} kept, ${changes(signs.length - keptIn(signs))}`
        yield { at: n && m ? 'same' : 'rest', say: n && m ? 'Compare from the top. Equal lines are kept. If two lines differ, first try to remove the old one, later to add the new one.' : 'One of the texts is empty, so there is nothing to compare.', vars: {}, diff: beside(input, '') }
        function* go(i, j, sofar) {
          const key = `${i},${j}`
          seen.set(key, (seen.get(key) ?? 0) + 1)
          if (i === n || j === m) {
            const rest = '-'.repeat(n - i) + '+'.repeat(m - j), all = sofar + rest, better = top === null || all.length < top.length
            tries++
            if (better) top = all
            if (better || shown < 9) { shown++; yield { at: 'rest', say: `Try ${tries}: ${told(all)}. ${tries === 1 ? 'The first answer, so the best so far.' : better ? 'Better than all before.' : `The best keeps ${keptIn(top)}.`}`, vars: { tries, kept: keptIn(all) }, diff: beside(input, all) } } else quiet++
            return rest
          }
          if (before[i] === after[j]) return `=${yield* go(i + 1, j + 1, `${sofar}=`)}`
          const less = `-${yield* go(i + 1, j, `${sofar}-`)}`, more = `+${yield* go(i, j + 1, `${sofar}+`)}`
          return less.length <= more.length ? less : more
        }
        const answer = yield* go(0, 0, ''), most = Math.max(...seen.values())
        yield { at: tries === 1 ? 'rest' : ['remove', 'add', 'pick'], say: `${tries === 1 ? 'There was only one possibility.' : `Of ${tries} tries the best keeps ${lines(keptIn(answer))}.`}${quiet ? ` The other ${quiet} are not shown here.` : ''}${most > 1 ? ` The same two ends came up as many as ${most} times.` : ''}`, vars: { tries }, diff: beside(input, answer) }
        return answer
      },
      code: {
        python: `
def what_changed(before, after):
    if not before or not after:
        return "-" * len(before) + "+" * len(after)  #@ rest
    if before[0] == after[0]:                        #@ same
        return "=" + what_changed(before[1:], after[1:])   #@ same
    less = "-" + what_changed(before[1:], after)     #@ remove
    more = "+" + what_changed(before, after[1:])     #@ add
    return less if len(less) <= len(more) else more  #@ pick
`,
        js: `
function whatChanged(before, after) {
  if (!before.length || !after.length) {
    return '-'.repeat(before.length) + '+'.repeat(after.length);   //@ rest
  }
  if (before[0] === after[0]) {                                    //@ same
    return '=' + whatChanged(before.slice(1), after.slice(1));     //@ same
  }
  const less = '-' + whatChanged(before.slice(1), after);          //@ remove
  const more = '+' + whatChanged(before, after.slice(1));          //@ add
  return less.length <= more.length ? less : more;                 //@ pick
}
`,
        java: `
class Solution {
  static String whatChanged(String[] before, String[] after) {
    return best(before, after, 0, 0);
  }

  static String best(String[] before, String[] after, int i, int j) {
    if (i == before.length || j == after.length) {
      return "-".repeat(before.length - i) + "+".repeat(after.length - j);   //@ rest
    }
    if (before[i].equals(after[j])) return "=" + best(before, after, i + 1, j + 1);   //@ same
    String less = "-" + best(before, after, i + 1, j);   //@ remove
    String more = "+" + best(before, after, i, j + 1);   //@ add
    return less.length() <= more.length() ? less : more; //@ pick
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string best(const vector<string>& before, const vector<string>& after, size_t i, size_t j) {
  if (i == before.size() || j == after.size()) {
    return string(before.size() - i, '-') + string(after.size() - j, '+');   //@ rest
  }
  if (before[i] == after[j]) return "=" + best(before, after, i + 1, j + 1);   //@ same
  string less = "-" + best(before, after, i + 1, j);   //@ remove
  string more = "+" + best(before, after, i, j + 1);   //@ add
  return less.size() <= more.size() ? less : more;     //@ pick
}

string whatChanged(const vector<string>& before, const vector<string>& after) {
  return best(before, after, 0, 0);
}
`,
      },
    },
    {
      id: 'table-from-the-ends',
      name: 'A table from the ends, then a walk from the top',
      time: 'O(n · m)', space: 'O(n · m)',
      cost: 'n and m are the numbers of lines. Filling the table takes one look at three neighbours for each cell. The walk after it takes at most n + m steps.',
      idea: [
        'A cell `stay[i][j]` says how many lines can be kept if only the old lines from place `i` on and the new ones from place `j` on are left. Equal lines at the front: one more than the cell diagonally below. Different ones: one of them goes, so take the larger of the cells below and to the right.',
        'The cell in the top left corner stands for both whole texts. Begin there and write the signs. Equal lines are kept. Otherwise go where the larger number is: down means the old line was removed, right means the new one was added.',
      ],
      right: 'The cells below, to the right and diagonally below belong to shorter ends, so they are ready when the table is filled from the bottom right. On the walk the number in the cell always says how many lines can still be kept. It only gets smaller when a line is really kept, so the walk keeps as many as the first cell has promised.',
      use: 'The usual way for texts of some hundred lines. For two files of 100,000 lines the table would be far too large.',
      views: { stay: { type: 'grid', label: 'lines that can be kept from here on' }, diff: DIFF },
      *steps(input) {
        const { before, after } = input, n = before.length, m = after.length, full = stayOf(before, after), rows = full.map((row, i) => row.map((v, j) => (i === n || j === m ? 0 : '')))
        const top = [...after.map(cut), 'end'], left = [...before.map(cut), 'end']
        let out = ''
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, stay: { rows, top, left, tone, arrows }, diff: beside(input, out) })
        yield draw('begin', 'If one of the texts is at its end, no more line can be kept. So the last row and the last column are 0.', {}, { good: [...upTo(m + 1).map((j) => [n, j]), ...upTo(n).map((i) => [i, m])] })
        for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
          const same = before[i] === after[j], down = full[i + 1][j], right = full[i][j + 1], from = same ? [i + 1, j + 1] : down >= right ? [i + 1, j] : [i, j + 1]
          rows[i][j] = full[i][j]
          yield draw(same ? 'match' : 'larger', same ? `Old from ${before[i]} on, new from ${after[j]} on: both begin with the same line. Keep it: 1 more than diagonally below, ${full[i + 1][j + 1]} + 1 = ${full[i][j]}.` : `Old from ${before[i]} on, new from ${after[j]} on: they differ. Without ${before[i]} ${down} can stay, without ${after[j]} ${right}. Write ${full[i][j]}.`, { i, j }, { pair: same ? [from] : [[i + 1, j], [i, j + 1]], [same ? 'good' : 'now']: [[i, j]] }, [[from, [i, j]]])
        }
        let i = 0, j = 0
        const way = []
        if (n && m) yield draw('walk', `The table is full: ${lines(full[0][0])} can be kept. Now walk from the top left and write down the signs.`, { i, j }, { now: [[0, 0]] })
        while (i < n && j < m) {
          const same = before[i] === after[j], down = full[i + 1][j], right = full[i][j + 1], at = [i, j], v = { i, j }
          way.push(at)
          if (same) { out += '='; yield draw('keep', `Both lines are ${before[i]}. Keep it and go diagonally on.`, v, { kept: way, good: [at] }, [[at, [++i, ++j]]]) }
          else if (down >= right) { out += '-'; yield draw('remove', `${before[i]} and ${after[j]} differ. Below stands ${down}, on the right ${right}. ${down === right ? 'Equal, so just go down' : 'So go down'}: ${before[i]} was removed.`, v, { kept: way, now: [at], pair: [[i + 1, j]] }, [[at, [++i, j]]]) }
          else { out += '+'; yield draw('add', `${before[i]} and ${after[j]} differ. Below stands ${down}, on the right ${right}. So go right: ${after[j]} was added.`, v, { kept: way, now: [at], pair: [[i, j + 1]] }, [[at, [i, ++j]]]) }
        }
        out += '-'.repeat(n - i) + '+'.repeat(m - j)
        const last = i < n ? `The new text is at its end. What is left of the old one was removed: ${lines(n - i)}.` : j < m ? `The old text is at its end. What is left of the new one was added: ${lines(m - j)}.` : 'Both texts are at their end.'
        yield draw('rest', `${last} In all ${lines(full[0][0])} kept.`, { i, j }, { kept: way, good: [[i, j]] })
        return out
      },
      code: {
        python: `
def what_changed(before, after):
    n, m = len(before), len(after)
    stay = [[0] * (m + 1) for _ in range(n + 1)]     #@ begin
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            if before[i] == after[j]:
                stay[i][j] = stay[i + 1][j + 1] + 1  #@ match
            else:
                stay[i][j] = max(stay[i + 1][j], stay[i][j + 1])   #@ larger
    signs, i, j = "", 0, 0                           #@ walk
    while i < n and j < m:
        if before[i] == after[j]:
            signs, i, j = signs + "=", i + 1, j + 1  #@ keep
        elif stay[i + 1][j] >= stay[i][j + 1]:
            signs, i = signs + "-", i + 1            #@ remove
        else:
            signs, j = signs + "+", j + 1            #@ add
    return signs + "-" * (n - i) + "+" * (m - j)     #@ rest
`,
        js: `
function whatChanged(before, after) {
  const n = before.length, m = after.length;
  const stay = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));   //@ begin
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (before[i] === after[j]) stay[i][j] = stay[i + 1][j + 1] + 1;   //@ match
      else stay[i][j] = Math.max(stay[i + 1][j], stay[i][j + 1]);        //@ larger
    }
  }
  let signs = '', i = 0, j = 0;                      //@ walk
  while (i < n && j < m) {
    if (before[i] === after[j]) {
      signs += '='; i++; j++;                        //@ keep
    } else if (stay[i + 1][j] >= stay[i][j + 1]) {
      signs += '-'; i++;                             //@ remove
    } else {
      signs += '+'; j++;                             //@ add
    }
  }
  return signs + '-'.repeat(n - i) + '+'.repeat(m - j);   //@ rest
}
`,
        java: `
class Solution {
  static String whatChanged(String[] before, String[] after) {
    int n = before.length, m = after.length;
    int[][] stay = new int[n + 1][m + 1];            //@ begin
    for (int i = n - 1; i >= 0; i--) {
      for (int j = m - 1; j >= 0; j--) {
        if (before[i].equals(after[j])) stay[i][j] = stay[i + 1][j + 1] + 1;   //@ match
        else stay[i][j] = Math.max(stay[i + 1][j], stay[i][j + 1]);            //@ larger
      }
    }
    StringBuilder signs = new StringBuilder();
    int i = 0, j = 0;                                //@ walk
    while (i < n && j < m) {
      if (before[i].equals(after[j])) {
        signs.append('='); i++; j++;                 //@ keep
      } else if (stay[i + 1][j] >= stay[i][j + 1]) {
        signs.append('-'); i++;                      //@ remove
      } else {
        signs.append('+'); j++;                      //@ add
      }
    }
    return signs + "-".repeat(n - i) + "+".repeat(m - j);   //@ rest
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string whatChanged(const vector<string>& before, const vector<string>& after) {
  int n = before.size(), m = after.size();
  vector<vector<int>> stay(n + 1, vector<int>(m + 1, 0));   //@ begin
  for (int i = n - 1; i >= 0; i--) {
    for (int j = m - 1; j >= 0; j--) {
      if (before[i] == after[j]) stay[i][j] = stay[i + 1][j + 1] + 1;   //@ match
      else stay[i][j] = max(stay[i + 1][j], stay[i][j + 1]);            //@ larger
    }
  }
  string signs;
  int i = 0, j = 0;                                  //@ walk
  while (i < n && j < m) {
    if (before[i] == after[j]) {
      signs += '='; i++; j++;                        //@ keep
    } else if (stay[i + 1][j] >= stay[i][j + 1]) {
      signs += '-'; i++;                             //@ remove
    } else {
      signs += '+'; j++;                             //@ add
    }
  }
  return signs + string(n - i, '-') + string(m - j, '+');   //@ rest
}
`,
      },
    },
    {
      id: 'how-far-with-d-changes',
      name: 'How far do you get with 0, 1, 2 … changes?',
      time: 'O((n + m) · d)', space: 'O((n + m) · d)', growth: false,
      cost: 'n and m are the numbers of lines and d is the number of removed and added lines. Two versions of a text often differ in a few lines only, and then this is far less than n · m.',
      idea: [
        'Think of a map: a step down is a removed line, a step to the right an added one, and where two lines are equal there is a diagonal step. The diagonal costs nothing, so always slide as far as it goes. The question is now: with how few changes do you get from the top left to the bottom right?',
        'Round 0 slides without any change. In round 1 you step once, down or right, and slide again, and so on. For each round remember only the farthest place on every diagonal; `k = i - j` tells which diagonal it is. The first round that reaches the corner is the best. Going back through the rounds gives the signs.',
      ],
      right: 'Fewest changes and most kept lines are the same thing, because every line that is not kept is one change. A place that is farther on the same diagonal is never worse: from there everything can be reached at least as cheaply. So the nearer places may be forgotten, and the rounds are done in the order of their number of changes.',
      use: 'For long texts with few differences, such as two versions of a program. This is the idea behind the comparison in version control tools. For two texts without a common line it is not faster than the table.',
      views: { map: { type: 'grid', label: 'changes needed to get to a place' }, diff: DIFF },
      *steps(input) {
        const { before, after } = input, n = before.length, m = after.length, cells = upTo(n + 1).map(() => Array(m + 1).fill('')), old = [], top = ['', ...after.map(cut)], left = ['', ...before.map(cut)]
        const draw = (at, say, vars, tone = {}, arrows = [], signs = '') => ({ at, say, vars, map: { rows: cells, top, left, tone: { kept: [...old], ...tone }, arrows }, diff: beside(input, signs) })
        const ways = new Map()
        let far = new Map()
        for (let d = 0; ; d++) {
          const next = new Map()
          for (let k = -d; k <= d; k += 2) {
            if (k < -m || k > n) continue
            const gone = (far.get(k - 1) ?? n) < n ? far.get(k - 1) + 1 : -1, come = far.has(k + 1) && far.get(k + 1) - k <= m ? far.get(k + 1) : -1, start = d ? Math.max(gone, come) : 0
            if (start < 0) continue
            const removed = d > 0 && gone === start, base = d ? ways.get(`${d - 1},${removed ? k - 1 : k + 1}`) + (removed ? '-' : '+') : '', slide = [[start, start - k]]
            let i = start
            while (i < n && i - k < m && before[i] === after[i - k]) { i++; slide.push([i, i - k]) }
            for (const [r, c] of slide) if (cells[r][c] === '') cells[r][c] = d
            const free = slide.length - 1, signs = base + '='.repeat(free), end = i === n && i - k === m, from = d ? (removed ? [start - 1, start - k] : [start, start - k - 1]) : null
            next.set(k, i)
            ways.set(`${d},${k}`, signs)
            const arrows = [...(from ? [[from, slide[0]]] : []), ...slide.slice(1).map((q, s) => [slide[s], q])]
            const slid = free ? `The next ${free === 1 ? 'lines are' : `${free} lines are`} equal, so slide on for free.` : end ? '' : i === n || i - k === m ? 'One text is at its end.' : d ? `Then ${before[i]} and ${after[i - k]} differ.` : `The first lines, ${before[0]} and ${after[0]}, differ at once.`
            yield draw(d ? (free ? [removed ? 'remove' : 'add', 'slide'] : removed ? 'remove' : 'add') : free ? ['start', 'slide'] : 'start', `${d ? `${changes(d)}, the last one: ${removed ? `remove ${before[start - 1]}` : `add ${after[start - k - 1]}`}.` : 'No change yet.'} ${slid}`.trim(), { d, k }, { pair: slide.slice(0, -1), good: [slide.at(-1)] }, arrows, signs)
            old.push(...slide)
            if (end) {
              const path = [[0, 0]]
              for (const s of signs) { const [r, c] = path.at(-1); path.push([r + (s !== '+'), c + (s !== '-')]) }
              yield draw('corner', `The bottom right corner is reached with ${changes(d)}, and with fewer it was not. Going back the way gives the signs: ${lines(keptIn(signs))} kept.`, { d }, { good: path }, path.slice(1).map((q, s) => [path[s], q]), signs)
              return signs
            }
          }
          far = next
        }
      },
      code: {
        python: `
def what_changed(before, after):
    n, m = len(before), len(after)

    def removed(far, k):
        return far[k - 1] + 1 if far.get(k - 1, n) < n else -1

    def added(far, k):
        return far[k + 1] if k + 1 in far and far[k + 1] - k <= m else -1

    rounds, d = [], 0
    while not rounds or rounds[-1].get(n - m) != n:
        far = {}
        for k in range(-d, d + 1, 2):
            i = 0                                    #@ start
            if d > 0:
                i = max(removed(rounds[-1], k), added(rounds[-1], k))   #@ remove add
            if i < 0 or not -m <= k <= n:
                continue
            while i < n and i - k < m and before[i] == after[i - k]:
                i += 1                               #@ slide
            far[k] = i
        rounds.append(far)
        d += 1

    signs, i, k = "", n, n - m                       #@ corner
    for far in reversed(rounds[:-1]):                #@ corner
        gone = removed(far, k)                       #@ corner
        start = max(gone, added(far, k))
        signs += "=" * (i - start) + ("-" if gone == start else "+")   #@ corner
        i, k = (start - 1, k - 1) if gone == start else (start, k + 1)   #@ corner
    return "=" * i + signs[::-1]                     #@ corner
`,
        js: `
function whatChanged(before, after) {
  const n = before.length, m = after.length, rounds = [];
  const removed = (far, k) => ((far.get(k - 1) ?? n) < n ? far.get(k - 1) + 1 : -1);
  const added = (far, k) => ((far.get(k + 1) ?? Infinity) <= m + k ? far.get(k + 1) : -1);
  for (let d = 0; d === 0 || rounds[d - 1].get(n - m) !== n; d++) {
    const far = new Map(), last = rounds[d - 1];
    for (let k = -d; k <= d; k += 2) {
      let i = 0;                                     //@ start
      if (d > 0) i = Math.max(removed(last, k), added(last, k));   //@ remove add
      if (i < 0 || k < -m || k > n) continue;
      while (i < n && i - k < m && before[i] === after[i - k]) i++;   //@ slide
      far.set(k, i);
    }
    rounds.push(far);
  }
  let signs = '', i = n, k = n - m;                  //@ corner
  for (let d = rounds.length - 2; d >= 0; d--) {
    const gone = removed(rounds[d], k), start = Math.max(gone, added(rounds[d], k));   //@ corner
    signs = (gone === start ? '-' : '+') + '='.repeat(i - start) + signs;   //@ corner
    i = gone === start ? start - 1 : start;          //@ corner
    k += gone === start ? -1 : 1;                    //@ corner
  }
  return '='.repeat(i) + signs;                      //@ corner
}
`,
        java: `
import java.util.*;

class Solution {
  static int n, m;

  static int removed(int[] far, int k) {
    int i = far[m + k];
    return i >= 0 && i < n ? i + 1 : -1;
  }

  static int added(int[] far, int k) {
    int i = far[m + k + 2];
    return i - k <= m ? i : -1;
  }

  static String whatChanged(String[] before, String[] after) {
    n = before.length;
    m = after.length;
    List<int[]> rounds = new ArrayList<>();
    for (int d = 0; d == 0 || rounds.get(d - 1)[n + 1] != n; d++) {
      int[] far = new int[n + m + 3], last = d == 0 ? far : rounds.get(d - 1);
      Arrays.fill(far, -1);
      for (int k = -d; k <= d; k += 2) {
        if (k < -m || k > n) continue;
        int i = 0;                                   //@ start
        if (d > 0) i = Math.max(removed(last, k), added(last, k));   //@ remove add
        if (i < 0) continue;
        while (i < n && i - k < m && before[i].equals(after[i - k])) i++;   //@ slide
        far[m + 1 + k] = i;
      }
      rounds.add(far);
    }
    StringBuilder signs = new StringBuilder();
    int i = n, k = n - m;                            //@ corner
    for (int d = rounds.size() - 2; d >= 0; d--) {
      int gone = removed(rounds.get(d), k), start = Math.max(gone, added(rounds.get(d), k));   //@ corner
      signs.append("=".repeat(i - start)).append(gone == start ? '-' : '+');   //@ corner
      i = gone == start ? start - 1 : start;         //@ corner
      k += gone == start ? -1 : 1;                   //@ corner
    }
    return "=".repeat(i) + signs.reverse();          //@ corner
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string whatChanged(const vector<string>& before, const vector<string>& after) {
  int n = before.size(), m = after.size();
  auto removed = [&](const vector<int>& far, int k) {
    int i = far[m + k];
    return i >= 0 && i < n ? i + 1 : -1;
  };
  auto added = [&](const vector<int>& far, int k) {
    int i = far[m + k + 2];
    return i - k <= m ? i : -1;
  };
  vector<vector<int>> rounds;
  for (int d = 0; d == 0 || rounds[d - 1][n + 1] != n; d++) {
    vector<int> far(n + m + 3, -1);
    for (int k = -d; k <= d; k += 2) {
      if (k < -m || k > n) continue;
      int i = 0;                                     //@ start
      if (d > 0) i = max(removed(rounds[d - 1], k), added(rounds[d - 1], k));   //@ remove add
      if (i < 0) continue;
      while (i < n && i - k < m && before[i] == after[i - k]) i++;   //@ slide
      far[m + 1 + k] = i;
    }
    rounds.push_back(far);
  }
  string signs;
  int i = n, k = n - m;                              //@ corner
  for (int d = (int) rounds.size() - 2; d >= 0; d--) {
    int gone = removed(rounds[d], k), start = max(gone, added(rounds[d], k));   //@ corner
    signs += string(i - start, '=') + (gone == start ? '-' : '+');   //@ corner
    i = gone == start ? start - 1 : start;           //@ corner
    k += gone == start ? -1 : 1;                     //@ corner
  }
  reverse(signs.begin(), signs.end());
  return string(i, '=') + signs;                     //@ corner
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares line 1 with line 1, line 2 with line 2 and so on',
      js: `
function whatChanged(before, after) {
  let signs = '';
  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    if (i < before.length && before[i] === after[i]) signs += '=';
    else signs += (i < before.length ? '-' : '') + (i < after.length ? '+' : '');
  }
  return signs;
}
`,
    },
    {
      name: 'Keeps every old line that comes again somewhere further down',
      js: `
function whatChanged(before, after) {
  let signs = '', j = 0;
  for (const line of before) {
    const at = after.indexOf(line, j);
    if (at < 0) { signs += '-'; continue; }
    signs += '+'.repeat(at - j) + '=';
    j = at + 1;
  }
  return signs + '+'.repeat(after.length - j);
}
`,
    },
    {
      name: 'Calls a line kept if it stands anywhere in both texts',
      js: `
function whatChanged(before, after) {
  return before.map((x) => (after.includes(x) ? '=' : '-')).join('') + after.map((x) => (before.includes(x) ? '' : '+')).join('');
}
`,
    },
    {
      name: 'Forgets the lines that are left at the end of a text',
      js: `
function whatChanged(before, after) {
  const n = before.length, m = after.length, stay = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) stay[i][j] = before[i] === after[j] ? stay[i + 1][j + 1] + 1 : Math.max(stay[i + 1][j], stay[i][j + 1]);
  let signs = '', i = 0, j = 0;
  while (i < n && j < m) {
    if (before[i] === after[j]) { signs += '='; i++; j++; } else if (stay[i + 1][j] >= stay[i][j + 1]) { signs += '-'; i++; } else { signs += '+'; j++; }
  }
  return signs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing equal line numbers', text: 'A single line that is added at the top moves all others down. Then no line stands in its old place, and everything looks new although nearly nothing has changed.', wrong: 'Compares line 1 with line 1, line 2 with line 2 and so on', shows: { before: ['a', 'b'], after: ['c', 'a', 'b'] } },
    { title: 'Keeping the first line that fits', text: 'If a line went from the top to the bottom, keeping it means that all lines in between cannot be kept. One kept line then costs several others.', wrong: 'Keeps every old line that comes again somewhere further down', shows: { before: ['a', 'b', 'c'], after: ['b', 'c', 'a'] } },
    { title: 'Forgetting the order', text: 'Lines that changed places stand in both texts, but they cannot both be kept. The kept lines must have the same order here and there, otherwise the new text does not come out.', wrong: 'Calls a line kept if it stands anywhere in both texts', shows: { before: ['a', 'b'], after: ['b', 'a'] } },
    { title: 'Stopping when one text is at its end', text: 'What is left of the other text belongs into the answer too: old lines with a minus, new ones with a plus.', wrong: 'Forgets the lines that are left at the end of a text', shows: { before: ['a'], after: ['a', 'b'] } },
  ],
  questions: [
    { q: 'What does diff have to do with the longest common subsequence?', a: 'The kept lines are exactly a longest common subsequence, only with whole lines in place of letters. The answer here also needs the lines in between, so the table alone is not enough and you have to walk through it.' },
    { q: 'How do version control tools compare large files?', a: 'They first cut off what is equal at the beginning and at the end. Most files then get very short. For the rest they count changes as in the last way here, and they compare a short number for each line and not its letters.' },
    { q: 'Why do some comparisons look strange although they are right?', a: 'Because several answers keep equally many lines. Empty lines and lines with a single bracket occur often, and then the wrong ones are paired. Some tools therefore first pair the lines that occur only once in each text.' },
    { q: 'Can a changed line be shown as changed?', a: 'Here it comes out as one removed and one added line. Tools that show the changed words run the same comparison again inside of such a pair, with words in place of lines.' },
    { q: 'How much memory does the table need?', a: 'n · m numbers, because the walk needs all rows. If only the number of kept lines is wanted, two rows are enough. Daniel Hirschberg found a way in 1975 that gets the lines too with two rows, by splitting the old text in the middle again and again.' },
  ],
  related: ['longest-common-subsequence', 'fewest-deletions-until-equal', 'fewest-edits-between-two-words'],
}
