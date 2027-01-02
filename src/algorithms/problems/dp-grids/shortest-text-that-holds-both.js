const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const lamps = (n) => (n === 1 ? '1 lamp' : `${n} lamps`)
const quoted = (w) => (w ? `“${w}”` : 'nothing')
// The sign above the door, and which lamps are on by day and by night. `from` says for each lamp: d, n or both.
const signOf = (letters, from) => {
  const on = (who) => from.map((x, k) => (x === 'both' || x === who ? letters[k] : ''))
  const cells = (who, r) => from.flatMap((x, k) => (x === who ? [[r, k]] : [])), both = cells('both', 1)
  return letters.length ? { rows: [[...letters], on('day'), on('night')], left: ['sign', 'day', 'night'], tone: { pair: cells('day', 1), kept: cells('night', 2), good: [...both, ...both.map(([, k]) => [2, k])] } } : { rows: [[''], [''], ['']], left: ['sign', 'day', 'night'], tone: { gone: [[0, 0], [1, 0], [2, 0]] } }
}
const SIGN = { type: 'grid', label: 'the sign, and which lamps are on' }
// len[i][j]: lamps for the first i letters of one word and the first j of the other
const lengthsOf = (day, night) => {
  const len = upTo(day.length + 1).map((i) => upTo(night.length + 1).map((j) => i + j))
  for (let i = 1; i <= day.length; i++) for (let j = 1; j <= night.length; j++) len[i][j] = 1 + (day[i - 1] === night[j - 1] ? len[i - 1][j - 1] : Math.min(len[i - 1][j], len[i][j - 1]))
  return len
}
// The sign for these beginnings: its letters, and whose they are
const signFor = (len, day, night, i, j) => {
  const letters = [], from = []
  while (i || j) {
    const both = i && j && day[i - 1] === night[j - 1], up = !both && i && (!j || len[i - 1][j] <= len[i][j - 1])
    letters.unshift(both || up ? day[i - 1] : night[j - 1]); from.unshift(both ? 'both' : up ? 'day' : 'night')
    if (both || up) i--
    if (!up) j--
  }
  return { letters, from }
}
const holds = (text, word) => { let i = 0; for (const c of text) if (c === word[i]) i++; return i === word.length }

export default {
  rank: 524,
  title: 'Shortest text that holds both words',
  known: ['shortest common supersequence'],
  also: ['supersequence of two strings', 'merge two words into one', 'shortest combined string'],
  level: 'hard',
  tags: ['dynamic programming', 'recursion'],
  topics: ['dp-lcs'],
  about: 'Find a shortest text from which each of two words can be got by crossing out letters. What both words share is needed only once.',

  task: [
    'A bistro gets a row of light letters above its door. Each lamp is one letter and can be switched on or off, but it cannot move. By day the lamps that are on shall read `day`, and by night `night`, from left to right. Gaps between them do no harm.',
    'Lamps are expensive, so the row shall have as few as possible. Return the letters of such a row as one text. If there are several rows of the smallest length, return any of them.',
  ],
  call: {
    name: 'shortestSign',
    takes: {
      day: { type: 'string', label: 'Word by day', least: 1, upTo: 500, most: 4, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      night: { type: 'string', label: 'Word by night', least: 1, upTo: 500, most: 4, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'string',
  },
  examples: [
    { in: { day: 'tea', night: 'meat' }, out: 'tmeat', why: 'By day the lamps t, e, a are on, by night m, e, a, t. The letters e and a do both jobs. “mteat” is as short, and right too.' },
    { in: { day: 'rice', night: 'ribs' }, out: 'ricebs', why: 'Only r and i can be shared. All letters after them need a lamp of their own.' },
    { in: { day: 'pie', night: 'pie' }, out: 'pie', why: 'The same word by day and by night, so all lamps are always on.' },
  ],
  limits: [
    { is: '1 to 500 letters in each word', so: 'A question for each pair of beginnings makes at most 251,001 questions. The row has 1,000 lamps at most.' },
    { is: 'Only small letters from a to z', so: 'Letters are only compared, nothing else is done with them.' },
  ],
  hints: [
    'Which letter can stand on the last lamp? There are at most two candidates.',
    'If both words end with the same letter, one lamp is enough for it. What is left to ask then? And if they end with different letters?',
    'Work out only the number of lamps for all pairs of beginnings. How do you find the letters afterwards, without having kept any text?',
  ],
  // Several rows can be equally short: both words must come out, and it must have the known length.
  same: (got, want, { day, night }) => typeof got === 'string' && got.length === want.length && holds(got, day) && holds(got, night),
  asks: {
    views: { sign: SIGN },
    *steps({ day, night }) {
      const plain = (text, from) => ({ sign: signOf([...text], from) })
      yield { say: `One row of lamps has to read ${quoted(day)} by day and ${quoted(night)} by night.`, ...plain('teameat', ['day', 'day', 'day', 'night', 'night', 'night', 'night']) }
      yield { say: 'With the words one after the other that takes 7 lamps. By day the first three are on, by night the others.', ...plain('teameat', ['day', 'day', 'day', 'night', 'night', 'night', 'night']) }
      yield { say: 'Letters that both words have in the same order can share a lamp (green). With e and a shared, 5 lamps are enough.', ...plain('tmeat', ['day', 'night', 'both', 'both', 'night']) }
      yield { say: 'The t is in both words as well. But by day it comes before the e, by night after the a. So it needs two lamps.', sign: { ...signOf([...'tmeat'], ['day', 'night', 'both', 'both', 'night']), tone: { bad: [[1, 0], [2, 4]] } } }
      yield { say: 'No row with 4 lamps can do it. Return “tmeat” or another one with 5.', ...plain('tmeat', ['day', 'night', 'both', 'both', 'night']) }
    },
  },
  hidden: [
    { name: 'One letter each, the same', in: { day: 'o', night: 'o' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One letter each, different', in: { day: 'o', night: 'x' }, breaks: 'Code that forgets the letters that are left when one word is finished.', catches: ['Forgets the letters that are left when one word is finished'] },
    { name: 'One word is hidden in the other', in: { day: 'cat', night: 'cart' }, breaks: 'Code that lets only the end of one word overlap with the beginning of the other.', catches: ['Lets only the end of one word overlap with the beginning of the other', 'Adds the letters that are missing, wherever they stand'] },
    { name: 'Nothing in common', in: { day: 'fig', night: 'plum' }, breaks: 'Code that forgets the letters that are left when one word is finished.', catches: ['Forgets the letters that are left when one word is finished'] },
    { name: 'Read backwards', in: { day: 'abc', night: 'cba' }, breaks: 'Code that adds the letters that are missing, wherever they stand.', catches: ['Adds the letters that are missing, wherever they stand', 'Forgets the letters that are left when one word is finished'] },
    { name: 'Repeated letters', in: { day: 'aab', night: 'aba' }, breaks: 'Code that adds the letters that are missing, wherever they stand.', catches: ['Adds the letters that are missing, wherever they stand'] },
    { name: 'The end of one begins the other', in: { day: 'oats', night: 'atsu' }, breaks: 'Code that forgets the letters that are left when one word is finished.', catches: ['Forgets the letters that are left when one word is finished'] },
    { name: 'The first shared letter is a trap', in: { day: 'xabc', night: 'abcx' }, breaks: 'Code that shares every letter as soon as it comes up in the other word.', catches: ['Adds the letters that are missing, wherever they stand', 'Shares every letter as soon as it comes up in the other word', 'Forgets the letters that are left when one word is finished'] },
    { name: 'Only the last letter is shared', in: { day: 'soup', night: 'chip' }, breaks: 'Code that lets only the end of one word overlap with the beginning of the other.', catches: ['Lets only the end of one word overlap with the beginning of the other', 'Adds the letters that are missing, wherever they stand', 'Forgets the letters that are left when one word is finished'] },
    { name: 'Letters are left at the end', in: { day: 'pea', night: 'peas' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Random, size 500', size: 500, make: 'random', breaks: 'Ways that are right but too slow. “Try both letters for the next lamp” runs out of time here.', catches: ['try-both-next-lamps', 'Lets only the end of one word overlap with the beginning of the other', 'Adds the letters that are missing, wherever they stand', 'Shares every letter as soon as it comes up in the other word', 'Forgets the letters that are left when one word is finished'] },
    { name: 'Hardest, size 500', size: 500, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try both letters for the next lamp” runs out of time here.', catches: ['try-both-next-lamps', 'Adds the letters that are missing, wherever they stand', 'Forgets the letters that are left when one word is finished'] },
  ],
  random: (r, n) => { const pool = n ? 'abcdefgh' : r.pick(['ab', 'abc', 'abcd']); return { day: r.word(n ?? r.int(1, 4), pool), night: r.word(n ?? r.int(1, 4), pool) } },
  worst: (n) => ({ day: 'ab'.repeat(n).slice(0, n), night: 'cd'.repeat(n).slice(0, n) }),

  approaches: [
    {
      id: 'try-both-next-lamps',
      name: 'Try both letters for the next lamp',
      time: 'O(2^(n + m))', space: 'O(n² + m²)',
      cost: 'n and m are the lengths of the words. Wherever the next letters differ, the work splits into two, and only one of the words has got one letter shorter. Every open question keeps its own copy of both rests.',
      idea: [
        'Look at the first letters of both words. If they are equal, one lamp does for both. If not, the first lamp carries one of the two letters. Try both possibilities.',
        'For each one work out the shortest row for the letters that are still missing, and put the first lamp in front. The shorter row wins.',
      ],
      right: 'A lamp that carries neither of the two next letters would never be on, so it can be left out. So one of the two is first, and both are tried. With equal letters it can only help to use the lamp for both words at once: whoever uses it for one of them needs a second lamp with this letter later on.',
      use: 'For words of a few letters. After some steps the same two ends come up again and again, on different ways.',
      views: { sign: SIGN },
      *steps({ day, night }) {
        const n = day.length, m = night.length, seen = new Map()
        let tries = 0, best = null, quiet = 0, shown = 0
        yield { at: day[0] === night[0] ? 'same' : ['day', 'night'], say: day[0] === night[0] ? `Both words begin with ${day[0]}, so one lamp is enough for it.` : `The first lamp is ${day[0]} or ${night[0]}. Try ${day[0]} first, and ${night[0]} later.`, vars: {}, sign: signOf([], []) }
        function* go(i, j, letters, from) {
          const key = `${i},${j}`
          seen.set(key, (seen.get(key) ?? 0) + 1)
          if (i === n || j === m) {
            const all = [...letters, ...day.slice(i), ...night.slice(j)], whose = [...from, ...upTo(n - i).map(() => 'day'), ...upTo(m - j).map(() => 'night')], better = !best || all.length < best.length
            tries++
            if (better) best = all
            if (better || shown < 8) { shown++; yield { at: 'rest', say: `Try ${tries}: “${all.join('')}” has ${lamps(all.length)}. ${tries === 1 ? 'The first row, so the best so far.' : better ? 'Shorter than all before.' : `The best has ${best.length}.`}`, vars: { tries, best: best.length }, sign: signOf(all, whose) } } else quiet++
            return { all, whose }
          }
          if (day[i] === night[j]) return yield* go(i + 1, j + 1, [...letters, day[i]], [...from, 'both'])
          const a = yield* go(i + 1, j, [...letters, day[i]], [...from, 'day']), b = yield* go(i, j + 1, [...letters, night[j]], [...from, 'night'])
          return a.all.length <= b.all.length ? a : b
        }
        const { all, whose } = yield* go(0, 0, [], []), most = Math.max(...seen.values())
        yield { at: tries === 1 ? 'rest' : 'pick', say: `${tries === 1 ? 'There was only one possibility' : `The shortest of ${tries} tries`}: “${all.join('')}” with ${lamps(all.length)}.${quiet ? ` ${quiet} of the tries are not shown here.` : ''}${most > 1 ? ` The same two ends came up as often as ${most} times.` : ''}`, vars: { tries }, sign: signOf(all, whose) }
        return all.join('')
      },
      code: {
        python: `
def shortest_sign(day, night):
    if not day or not night:
        return day + night                           #@ rest
    if day[0] == night[0]:
        return day[0] + shortest_sign(day[1:], night[1:])   #@ same
    a = day[0] + shortest_sign(day[1:], night)       #@ day
    b = night[0] + shortest_sign(day, night[1:])     #@ night
    return a if len(a) <= len(b) else b         //@ pick
`,
        js: `
function shortestSign(day, night) {
  if (!day || !night) return day + night;            //@ rest
  if (day[0] === night[0]) {
    return day[0] + shortestSign(day.slice(1), night.slice(1));   //@ same
  }
  const a = day[0] + shortestSign(day.slice(1), night);      //@ day
  const b = night[0] + shortestSign(day, night.slice(1));    //@ night
  return a.length <= b.length ? a : b;          //@ pick
}
`,
        java: `
class Solution {
  static String shortestSign(String day, String night) {
    if (day.isEmpty() || night.isEmpty()) return day + night;   //@ rest
    char d = day.charAt(0), n = night.charAt(0);
    if (d == n) return d + shortestSign(day.substring(1), night.substring(1));   //@ same
    String a = d + shortestSign(day.substring(1), night);   //@ day
    String b = n + shortestSign(day, night.substring(1));   //@ night
    return a.length() <= b.length() ? a : b;    //@ pick
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string shortestSign(const string& day, const string& night) {
  if (day.empty() || night.empty()) return day + night;   //@ rest
  if (day[0] == night[0]) {
    return day[0] + shortestSign(day.substr(1), night.substr(1));   //@ same
  }
  string a = day[0] + shortestSign(day.substr(1), night);     //@ day
  string b = night[0] + shortestSign(day, night.substr(1));   //@ night
  return a.size() <= b.size() ? a : b;          //@ pick
}
`,
      },
    },
    {
      id: 'a-row-in-every-cell',
      name: 'A table with a whole row of lamps in each cell',
      time: 'O(n · m · (n + m))', space: 'O(m · (n + m))', growth: false,
      cost: 'n and m are the lengths of the words. There are n · m cells, and for each one a text of up to n + m letters is copied. Only the row before has to be kept.',
      idea: [
        'Ask the question for all beginnings of the two words, and write the answer itself into the cell: a shortest row for the first `i` letters of one word and the first `j` of the other. If one of them is empty, the row is just the other.',
        'Now look at the last lamp. If both beginnings end with the same letter, take the row from the cell diagonally above and add this letter once. If not, the last lamp is one of the two letters: take the row from above and add the letter of `day`, or the row from the left and add that of `night`. The shorter one stays.',
      ],
      right: 'The last lamp must be on by day or by night, otherwise it could go. So it carries the last letter of one of the beginnings. Without it the row is a shortest one for beginnings that are a letter shorter, and these cells are finished already. Both possibilities are compared, so nothing shorter is missed.',
      use: 'To see what a cell stands for. For long words the texts take a lot of room, though most of them are never used.',
      views: { table: { type: 'grid', label: 'the shortest row for each pair of beginnings' }, sign: { ...SIGN, label: 'the row of this cell' } },
      *steps({ day, night }) {
        const n = day.length, m = night.length, len = lengthsOf(day, night), text = (i, j) => signFor(len, day, night, i, j), rows = upTo(n + 1).map((i) => upTo(m + 1).map((j) => (i && j ? '' : day.slice(0, i) + night.slice(0, j))))
        const draw = (at, say, vars, i, j, tone = {}, arrows = []) => { const { letters, from } = text(i, j); return { at, say, vars, table: { rows, top: ['', ...night], left: ['', ...day], tone, arrows }, sign: signOf(letters, from) } }
        yield draw('begin', 'If one of the two is empty, the row is the beginning of the other word. So the edges are filled in at once.', {}, 0, m, { good: [...upTo(m + 1).map((j) => [0, j]), ...upTo(n).map((i) => [i + 1, 0])] })
        for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
          const d = day[i - 1], e = night[j - 1], here = text(i, j).letters.join('')
          rows[i][j] = here
          if (d === e) yield draw('same', `${quoted(day.slice(0, i))} and ${quoted(night.slice(0, j))} both end with ${d}. Take the row for the beginnings without it, ${rows[i - 1][j - 1] ? quoted(rows[i - 1][j - 1]) : 'still empty'}, and add one lamp for both.`, { i: i - 1, j: j - 1 }, i, j, { pair: [[i - 1, j - 1]], good: [[i, j]] }, [[[i - 1, j - 1], [i, j]]])
          else {
            const up = rows[i - 1][j], back = rows[i][j - 1], first = up.length <= back.length
            yield draw(['compare', first ? 'day' : 'night'], `${quoted(day.slice(0, i))} and ${quoted(night.slice(0, j))}: the last lamp is ${d} or ${e}. “${up}” and ${d}, or “${back}” and ${e}. ${up.length === back.length ? 'Both are equally long, take the first' : 'The shorter one is'}: “${here}”.`, { i: i - 1, j: j - 1 }, i, j, { pair: [[i - 1, j], [i, j - 1]], good: [[i, j]] }, [[first ? [i - 1, j] : [i, j - 1], [i, j]]])
          }
        }
        yield draw('end', `The last cell holds both whole words: “${rows[n][m]}” with ${lamps(rows[n][m].length)}.`, {}, n, m, { good: [[n, m]] })
        return rows[n][m]
      },
      code: {
        python: `
def shortest_sign(day, night):
    best = [night[:j] for j in range(len(night) + 1)]   #@ begin
    for i, d in enumerate(day):
        row = [day[:i + 1]]                          #@ begin
        for j, e in enumerate(night):
            if d == e:
                row.append(best[j] + d)              #@ same
            elif len(best[j + 1]) <= len(row[j]):   #@ compare
                row.append(best[j + 1] + d)          #@ day
            else:
                row.append(row[j] + e)               #@ night
        best = row
    return best[-1]                                  #@ end
`,
        js: `
function shortestSign(day, night) {
  let best = Array.from({ length: night.length + 1 }, (_, j) => night.slice(0, j));   //@ begin
  for (let i = 0; i < day.length; i++) {
    const row = [day.slice(0, i + 1)];               //@ begin
    for (let j = 0; j < night.length; j++) {
      if (day[i] === night[j]) row.push(best[j] + day[i]);                       //@ same
      else if (best[j + 1].length <= row[j].length) row.push(best[j + 1] + day[i]);   //@ compare day
      else row.push(row[j] + night[j]);              //@ night
    }
    best = row;
  }
  return best[night.length];                         //@ end
}
`,
        java: `
class Solution {
  static String shortestSign(String day, String night) {
    int n = day.length(), m = night.length();
    String[] best = new String[m + 1];
    for (int j = 0; j <= m; j++) best[j] = night.substring(0, j);   //@ begin
    for (int i = 0; i < n; i++) {
      char d = day.charAt(i);
      String[] row = new String[m + 1];
      row[0] = day.substring(0, i + 1);              //@ begin
      for (int j = 0; j < m; j++) {
        char e = night.charAt(j);
        if (d == e) row[j + 1] = best[j] + d;        //@ same
        else if (best[j + 1].length() <= row[j].length()) row[j + 1] = best[j + 1] + d;   //@ compare day
        else row[j + 1] = row[j] + e;                //@ night
      }
      best = row;
    }
    return best[m];                                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string shortestSign(const string& day, const string& night) {
  int n = day.size(), m = night.size();
  vector<string> best(m + 1);
  for (int j = 0; j <= m; j++) best[j] = night.substr(0, j);   //@ begin
  for (int i = 0; i < n; i++) {
    vector<string> row(m + 1);
    row[0] = day.substr(0, i + 1);                   //@ begin
    for (int j = 0; j < m; j++) {
      if (day[i] == night[j]) row[j + 1] = best[j] + day[i];                          //@ same
      else if (best[j + 1].size() <= row[j].size()) row[j + 1] = best[j + 1] + day[i];   //@ compare day
      else row[j + 1] = row[j] + night[j];           //@ night
    }
    best = row;
  }
  return best[m];                                    //@ end
}
`,
      },
    },
    {
      id: 'only-the-lengths',
      name: 'Keep only the lengths, read the letters at the end',
      time: 'O(n · m)', space: 'O(n · m)',
      cost: 'n and m are the lengths of the words. Each cell is one comparison and one addition. The walk back takes at most n + m steps.',
      idea: [
        'To choose between two rows only their lengths are compared. So write only the number of lamps into each cell: diagonally above and 1 more if both letters are equal, otherwise the smaller one of above and left, and 1 more.',
        'The letters are found afterwards. Begin in the last cell and ask which cell it came from. Diagonally: one lamp for both. From above: a lamp for the letter of `day`. From the left: one for the letter of `night`. In this way the row is written from its last lamp to its first.',
      ],
      right: 'The numbers are the lengths of the texts in the way before, cell by cell. On the walk each step goes to a cell with exactly one lamp less and writes one lamp. At the edge only one word is left, and its beginning is needed as a whole. So the row has just as many lamps as the last cell says.',
      use: 'The one to hand in. The same two steps, numbers first and the way back afterwards, work for most questions that want the best choice itself and not only how good it is.',
      views: { table: { type: 'grid', label: 'fewest lamps for each pair of beginnings' }, sign: SIGN },
      *steps({ day, night }) {
        const n = day.length, m = night.length, len = lengthsOf(day, night), rows = len.map((row, i) => row.map((v, j) => (i && j ? '' : v))), letters = [], from = [], way = []
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, table: { rows, top: ['', ...night], left: ['', ...day], tone, arrows }, sign: signOf(letters, from) })
        yield draw('begin', 'At the edges one word is still empty, so there are as many lamps as the other has letters.', {}, { good: [...upTo(m + 1).map((j) => [0, j]), ...upTo(n).map((i) => [i + 1, 0])] })
        let i, j
        for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) {
          const d = day[i - 1], e = night[j - 1], up = len[i - 1][j], back = len[i][j - 1]
          rows[i][j] = len[i][j]
          yield draw(d === e ? 'same' : 'differ', d === e ? `Both end with ${d}, one lamp for both. Diagonally above and 1 more: ${len[i - 1][j - 1]} + 1 = ${len[i][j]}.` : `${d} or ${e} on the last lamp. Above ${up}, on the left ${back}. ${up === back ? 'Take one of them' : 'Take the smaller one'} and 1 more: ${len[i][j]}.`, { i, j }, { pair: d === e ? [[i - 1, j - 1]] : [[i - 1, j], [i, j - 1]], good: [[i, j]] }, [[d === e ? [i - 1, j - 1] : up <= back ? [i - 1, j] : [i, j - 1], [i, j]]])
        }
        i = n; j = m
        while (i && j) {
          const d = day[i - 1], e = night[j - 1], here = [i, j], up = len[i - 1][j], back = len[i][j - 1], v = { i, j }
          way.push(here)
          if (d === e) { letters.unshift(d); from.unshift('both'); i--; j--; yield draw('both', `Both words end with ${d} here. One lamp for both, and diagonally up.`, v, { kept: [...way], good: [[i, j]] }, [[here, [i, j]]]) }
          else if (up <= back) { letters.unshift(d); from.unshift('day'); i--; yield draw('day', `${d} and ${e} differ. Above stands ${up}, on the left ${back}. ${up === back ? 'Both would do, so go up' : 'Go up'} and write ${d}, the letter by day.`, v, { kept: [...way], good: [[i, j]] }, [[here, [i, j]]]) }
          else { letters.unshift(e); from.unshift('night'); j--; yield draw('night', `${d} and ${e} differ. Above stands ${up}, on the left ${back}. Go left and write ${e}, the letter by night.`, v, { kept: [...way], good: [[i, j]] }, [[here, [i, j]]]) }
        }
        const rest = day.slice(0, i) + night.slice(0, j)
        letters.unshift(...rest); from.unshift(...[...rest].map(() => (i ? 'day' : 'night')))
        yield draw('rest', `${rest ? `At the edge ${quoted(rest)} is left, and comes in front.` : 'The first corner is reached, and nothing is left.'} The row is “${letters.join('')}” with ${lamps(letters.length)}.`, { i, j }, { kept: way, good: [[i, j]] })
        return letters.join('')
      },
      code: {
        python: `
def shortest_sign(day, night):
    n, m = len(day), len(night)
    lamps = [[i + j for j in range(m + 1)] for i in range(n + 1)]   #@ begin
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if day[i - 1] == night[j - 1]:
                lamps[i][j] = lamps[i - 1][j - 1] + 1   #@ same
            else:
                lamps[i][j] = min(lamps[i - 1][j], lamps[i][j - 1]) + 1   #@ differ
    row, i, j = [], n, m
    while i > 0 and j > 0:
        if day[i - 1] == night[j - 1]:
            row.append(day[i - 1])                   #@ both
            i, j = i - 1, j - 1
        elif lamps[i - 1][j] <= lamps[i][j - 1]:
            row.append(day[i - 1])                   #@ day
            i -= 1
        else:
            row.append(night[j - 1])                 #@ night
            j -= 1
    return day[:i] + night[:j] + "".join(reversed(row))   #@ rest
`,
        js: `
function shortestSign(day, night) {
  const n = day.length, m = night.length;
  const lamps = [];
  for (let i = 0; i <= n; i++) lamps.push(Array.from({ length: m + 1 }, (_, j) => i + j));   //@ begin
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (day[i - 1] === night[j - 1]) lamps[i][j] = lamps[i - 1][j - 1] + 1;   //@ same
      else lamps[i][j] = Math.min(lamps[i - 1][j], lamps[i][j - 1]) + 1;        //@ differ
    }
  }
  const row = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    if (day[i - 1] === night[j - 1]) {
      row.push(day[--i]);                            //@ both
      j--;
    } else if (lamps[i - 1][j] <= lamps[i][j - 1]) {
      row.push(day[--i]);                            //@ day
    } else {
      row.push(night[--j]);                          //@ night
    }
  }
  return day.slice(0, i) + night.slice(0, j) + row.reverse().join('');   //@ rest
}
`,
        java: `
class Solution {
  static String shortestSign(String day, String night) {
    int n = day.length(), m = night.length();
    int[][] lamps = new int[n + 1][m + 1];
    for (int i = 0; i <= n; i++) {
      for (int j = 0; j <= m; j++) {
        if (i == 0 || j == 0) lamps[i][j] = i + j;   //@ begin
        else if (day.charAt(i - 1) == night.charAt(j - 1)) {
          lamps[i][j] = lamps[i - 1][j - 1] + 1;     //@ same
        } else {
          lamps[i][j] = Math.min(lamps[i - 1][j], lamps[i][j - 1]) + 1;   //@ differ
        }
      }
    }
    StringBuilder row = new StringBuilder();
    int i = n, j = m;
    while (i > 0 && j > 0) {
      if (day.charAt(i - 1) == night.charAt(j - 1)) {
        row.append(day.charAt(--i));                 //@ both
        j--;
      } else if (lamps[i - 1][j] <= lamps[i][j - 1]) {
        row.append(day.charAt(--i));                 //@ day
      } else {
        row.append(night.charAt(--j));               //@ night
      }
    }
    return day.substring(0, i) + night.substring(0, j) + row.reverse();   //@ rest
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string shortestSign(const string& day, const string& night) {
  int n = day.size(), m = night.size();
  vector<vector<int>> lamps(n + 1, vector<int>(m + 1));
  for (int i = 0; i <= n; i++) {
    for (int j = 0; j <= m; j++) {
      if (i == 0 || j == 0) lamps[i][j] = i + j;     //@ begin
      else if (day[i - 1] == night[j - 1]) lamps[i][j] = lamps[i - 1][j - 1] + 1;   //@ same
      else lamps[i][j] = min(lamps[i - 1][j], lamps[i][j - 1]) + 1;   //@ differ
    }
  }
  string row;
  int i = n, j = m;
  while (i > 0 && j > 0) {
    if (day[i - 1] == night[j - 1]) {
      row += day[--i];                               //@ both
      j--;
    } else if (lamps[i - 1][j] <= lamps[i][j - 1]) {
      row += day[--i];                               //@ day
    } else {
      row += night[--j];                             //@ night
    }
  }
  reverse(row.begin(), row.end());
  return day.substr(0, i) + night.substr(0, j) + row;   //@ rest
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets only the end of one word overlap with the beginning of the other',
      js: `
function shortestSign(day, night) {
  const join = (a, b) => { for (let k = Math.min(a.length, b.length); ; k--) if (a.endsWith(b.slice(0, k))) return a + b.slice(k); };
  const one = join(day, night), other = join(night, day);
  return one.length <= other.length ? one : other;
}
`,
    },
    {
      name: 'Adds the letters that are missing, wherever they stand',
      js: `
function shortestSign(day, night) {
  let row = day;
  for (const c of new Set(night)) row += c.repeat(Math.max(0, night.split(c).length - day.split(c).length));
  return row;
}
`,
    },
    {
      name: 'Shares every letter as soon as it comes up in the other word',
      js: `
function shortestSign(day, night) {
  let row = '', j = 0;
  for (const c of day) {
    const at = night.indexOf(c, j);
    if (at >= 0) { row += night.slice(j, at); j = at + 1; }
    row += c;
  }
  return row + night.slice(j);
}
`,
    },
    {
      name: 'Forgets the letters that are left when one word is finished',
      js: `
function shortestSign(day, night) {
  const n = day.length, m = night.length, len = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => i + j));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) len[i][j] = 1 + (day[i - 1] === night[j - 1] ? len[i - 1][j - 1] : Math.min(len[i - 1][j], len[i][j - 1]));
  let row = '', i = n, j = m;
  while (i && j) {
    if (day[i - 1] === night[j - 1]) { row = day[--i] + row; j--; } else if (len[i - 1][j] <= len[i][j - 1]) row = day[--i] + row; else row = night[--j] + row;
  }
  return row;
}
`,
    },
  ],
  mistakes: [
    { title: 'Pushing the words together at the ends', text: 'Then each word stands in the row in one piece. But gaps are allowed, so letters in the middle can be shared as well, and the row gets shorter.', wrong: 'Lets only the end of one word overlap with the beginning of the other', shows: { day: 'cat', night: 'cart' } },
    { title: 'Counting letters and forgetting the order', text: 'A row with all letters that are needed is not enough. Lamps cannot move, so each word has to come out from left to right.', wrong: 'Adds the letters that are missing, wherever they stand', shows: { day: 'ab', night: 'ba' } },
    { title: 'Sharing the first letter that fits', text: 'If a letter comes early in one word and late in the other, sharing it means that everything in between cannot be shared. One lamp is saved, and several are lost.', wrong: 'Shares every letter as soon as it comes up in the other word', shows: { day: 'xab', night: 'abx' } },
    { title: 'Stopping at the edge of the table', text: 'When one word is finished on the way back, letters of the other can be left. They all belong to the front of the row.', wrong: 'Forgets the letters that are left when one word is finished', shows: { day: 'tab', night: 'ab' } },
  ],
  questions: [
    { q: 'Can I know the length without building the row?', a: 'Yes, and two rows of numbers are enough for it. Another way is to count how many letters the words can share at most in the same order. Every shared letter saves one lamp, so the length is `n + m` minus that count.' },
    { q: 'Can I also begin with the common letters and weave the rest around them?', a: 'Yes. Take a longest common subsequence. For each of its letters write first what comes before it in the one word, then what comes before it in the other, and then the letter once. At the end add both rests.' },
    { q: 'Is it the same as the shortest text in which both words stand in one piece?', a: 'No. There the letters of a word have to lie next to each other, so the words can only overlap at the ends, or one stands inside the other. For two words that is easier, for many words it becomes one of the hard problems.' },
    { q: 'What about three or more words?', a: 'For three words the table gets a third direction, and the time is the product of all three lengths. For any number of words no fast way is known. Joining two at a time gives a row that works, but often not a shortest one.' },
    { q: 'How many shortest rows are there?', a: 'Often very many. Count them with a second table: where the letters are equal, take the number from the diagonal, otherwise add those of the neighbours with the smaller length. No text is counted twice, because the two neighbours lead to different last letters.' },
  ],
  related: ['longest-common-subsequence', 'what-changed-between-two-texts', 'are-two-words-woven-into-a-third'],
}
