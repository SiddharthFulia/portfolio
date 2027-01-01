const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const L = 'abcdefghijklmnopqrstuvwxyz'
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// A pattern as a number, written out: 5 with two drums and three strokes is bab
const word = (code, len, drums) => upTo(len).map((i) => L[Math.floor(code / drums ** (len - 1 - i)) % drums]).join('')
const strokes = (x) => (x === 1 ? '1 stroke' : `${x} strokes`)
const patterns = (x) => (x === 1 ? '1 pattern' : `${x} patterns`)
// The points are the last k - 1 strokes, the arrows are the patterns
function network(drums, k) {
  const points = drums ** (k - 1), all = drums ** k
  const from = (code) => Math.floor(code / drums), to = (code) => code % points, name = (p) => (k === 1 ? 'the start' : word(p, k - 1, drums))
  const pos = points === 4 && drums === 2 ? [[0, 1], [1.5, 0], [1.5, 2], [3, 1]] : points > 4 ? upTo(points).map((p) => [2 * Math.cos(2 * Math.PI * p / points - 3), 1.6 * Math.sin(2 * Math.PI * p / points - 3)]) : null
  // A pattern such as aaa leads from its point back to the same one. It has no arrow, only its drum stands beside the point
  const links = (codes) => codes.filter((code) => from(code) !== to(code)).map((code) => [from(code), to(code)])
  const edges = links(upTo(all)).map(([a, b]) => [a, b, L[b % drums]])
  const draw = (free, { kept = [], now = [], good = [], tone = {} } = {}) => ({ nodes: upTo(points).map((p) => (k === 1 ? '•' : name(p))), edges, ...(pos ? { pos } : {}), paths: { kept: links(kept), good: links(good), now: links(now) }, tone, notes: upTo(points).map((p) => free(p).map((c) => L[c]).join(' ')) })
  return { points, all, from, to, name, pat: (code) => word(code, k, drums), draw }
}
// All patterns as a table, one line for each beginning
const across = (drums) => (drums === 1 ? 1 : drums === 2 ? 4 : 9)
const inRows = (cells, drums) => { const w = Math.min(cells.length, across(drums)); return upTo(Math.ceil(cells.length / w)).map((r) => cells.slice(r * w, r * w + w)) }
const spots = (tone, drums) => Object.fromEntries(Object.entries(tone).map(([key, codes]) => [key, codes.map((c) => [Math.floor(c / across(drums)), c % across(drums)])]))
const fullRow = (got, drums, k) => typeof got === 'string' && got.length === drums ** k + k - 1 && [...got].every((c) => c >= 'a' && L.indexOf(c) < drums) && new Set(upTo(drums ** k).map((i) => got.slice(i, i + k))).size === drums ** k
// The largest exercises with at most `most` patterns, one for each number of drums
const sizes = (most) => upTo(25).map((i) => { const drums = i + 2; let k = 1; while (k < 16 && drums ** (k + 1) <= most) k++; return { drums, k } }).filter(({ drums, k }) => drums ** k <= most)
// The beginning that the wrong answers share: all patterns in the order of the alphabet
const ALL = "const L = 'abcdefghijklmnopqrstuvwxyz'.slice(0, drums); let all = ['']; for (let i = 0; i < k; i++) all = all.flatMap((p) => [...L].map((c) => p + c));"

export default {
  rank: 792,
  title: 'Shortest row that contains every code',
  known: ['de Bruijn sequence', 'Eulerian circuit'],
  also: ['de Bruijn graph', 'shortest superstring of all k-letter words', 'cracking the safe', 'prefer-largest greedy'],
  level: 'hard',
  sections: ['advanced-strings'],
  tags: ['graph', 'stack', 'greedy', 'backtracking'],
  topics: ['graph-traversal', 'graphs'],
  about: 'A drummer wants to practise every pattern of k strokes in one row without a pause. Find a shortest row in which all of them come up.',

  task: [
    'A drummer has `drums` drums, named a, b, c and so on. She wants to practise **every pattern** of `k` strokes. With the drums a and b and `k` = 3 the patterns are aaa, aab, aba and so on, up to bbb.',
    'She does not play them one by one. She plays one long row, and in it any `k` strokes side by side count as a pattern. The row aaab, for example, already has two of them: aaa and aab.',
    'Return a shortest row in which every pattern comes up, as a text of drum names. If several rows are equally short, any of them will do.',
  ],
  call: {
    name: 'drumExercise',
    takes: {
      drums: { type: 'int', label: 'Drums', min: 1, max: 26, most: 3 },
      k: { type: 'int', label: 'Strokes in a pattern', min: 1, max: 16, most: 3 },
    },
    gives: 'string',
    valid({ drums, k }) {
      if (drums ** k > 100000) return `${drums} drums and ${k} strokes make more than 100,000 patterns. Take fewer.`
    },
  },
  same: (got, want, { drums, k }) => fullRow(got, drums, k),
  examples: [
    { in: { drums: 2, k: 3 }, out: 'aaababbbaa', why: 'The patterns come up in this order: aaa, aab, aba, bab, abb, bbb, bba, baa. Each begins one stroke later than the one before it.' },
    { in: { drums: 3, k: 2 }, out: 'aabacbbcca', why: 'All nine patterns of two strokes: aa, ab, ba, ac, cb, bb, bc, cc and ca.' },
    { in: { drums: 3, k: 1 }, out: 'abc', why: 'A pattern is a single stroke here, so it is enough to play each drum once. Any other order is right as well.' },
  ],
  limits: [
    { is: '1 to 26 drums, patterns of 1 to 16 strokes' },
    { is: 'At most 100,000 patterns', so: 'With 10 drums and 5 strokes the row has 100,004 strokes. Each of them should be chosen at the first go.', met: ({ drums, k }) => drums ** k === 100000 },
  ],
  hints: [
    'How short can the row be at best? Each pattern needs its own place to begin. Count the places, and then what still follows after the last one.',
    'You have just played bab with two drums. Which patterns can come next? What do you have to know about the row to answer that?',
    'Draw a point for each group of k − 1 strokes, and for each pattern an arrow from its first k − 1 strokes to its last ones. What does a row without repeats look like in this picture?',
  ],
  asks: {
    views: { row: { type: 'row', label: 'one row of strokes', index: false }, all: { type: 'grid', label: 'the patterns of 3 strokes' } },
    *steps({ drums, k }) {
      const all = upTo(drums ** k).map((c) => word(c, k, drums)), draw = (say, row, tone, ptone = {}) => ({ say, row: { cells: [...row], tone }, all: { rows: inRows(all, drums), tone: spots(ptone, drums) } })
      yield draw('There are two drums, a and b, and a pattern has 3 strokes. That makes 2 · 2 · 2 = 8 patterns.', '', {})
      yield draw('Played one after the other, the 8 patterns take 8 · 3 = 24 strokes. All of them come up, but such a row is far too long.', '', {}, { good: upTo(8) })
      yield draw('Patterns may share strokes. In aaab the first three strokes are aaa, and the last three are aab.', 'aaab', { now: [1, 2, 3] }, { good: [0], now: [1] })
      yield draw('This row has only 10 strokes. But aab comes up twice in it and bbb is missing, so it does not count.', 'aaababbaab', { bad: [1, 2, 3, 7, 8, 9] }, { good: [0, 2, 3, 4, 5, 6], pair: [1], bad: [7] })
      yield draw('Here all 8 come up, each once. They begin at strokes 1 to 8, and the last one needs 2 strokes more. No row is shorter: return it.', 'aaababbbaa', { good: upTo(8) }, { good: upTo(8) })
    },
  },
  hidden: [
    { name: 'One drum and one stroke', in: { drums: 1, k: 1 }, breaks: 'Code that builds on the codes that are one shorter: with one stroke these are empty.' },
    { name: 'One drum only', in: { drums: 1, k: 16 }, breaks: 'Code that forgets that the row does not close to a ring.', catches: ['Forgets that the row does not close to a ring'] },
    { name: 'All 26 drums, single strokes', in: { drums: 26, k: 1 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two drums, pairs', in: { drums: 2, k: 2 }, breaks: 'Code that hangs the patterns on in alphabetical order, overlapping where it can.', catches: ['Takes the first drum that fits and stops when none does', 'Forgets that the row does not close to a ring', 'Hangs the patterns on in alphabetical order, overlapping where it can', 'Keeps a for last, but begins with the last drum'] },
    { name: 'Patterns of four strokes', in: { drums: 2, k: 4 }, breaks: 'Code that takes the first drum that fits and stops when none does.', catches: ['Takes the first drum that fits and stops when none does', 'Forgets that the row does not close to a ring', 'Hangs the patterns on in alphabetical order, overlapping where it can', 'Keeps a for last, but begins with the last drum'] },
    { name: 'Patterns of five strokes', in: { drums: 2, k: 5 }, breaks: 'Code that keeps a for last, but begins with the last drum.', catches: ['Takes the first drum that fits and stops when none does', 'Forgets that the row does not close to a ring', 'Hangs the patterns on in alphabetical order, overlapping where it can', 'Keeps a for last, but begins with the last drum'] },
    { name: 'Four drums, three strokes', in: { drums: 4, k: 3 }, breaks: 'Code that hangs the patterns on in alphabetical order, overlapping where it can.', catches: ['Takes the first drum that fits and stops when none does', 'Forgets that the row does not close to a ring', 'Hangs the patterns on in alphabetical order, overlapping where it can', 'Keeps a for last, but begins with the last drum'] },
    { name: 'Five drums, pairs', in: { drums: 5, k: 2 }, breaks: 'Code that takes the first drum that fits and stops when none does.', catches: ['Takes the first drum that fits and stops when none does', 'Forgets that the row does not close to a ring', 'Hangs the patterns on in alphabetical order, overlapping where it can', 'Keeps a for last, but begins with the last drum'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that keeps a for last, but begins with the last drum.', catches: ['Takes the first drum that fits and stops when none does', 'Forgets that the row does not close to a ring', 'Hangs the patterns on in alphabetical order, overlapping where it can', 'Keeps a for last, but begins with the last drum'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that forgets that the row does not close to a ring, or that takes the first drum that fits and stops when none does.', catches: ['Takes the first drum that fits and stops when none does', 'Forgets that the row does not close to a ring', 'Keeps a for last, but begins with the last drum'] },
  ],
  random(r, n) {
    if (n === undefined) { const drums = r.int(1, 3); return { drums, k: r.int(1, drums === 3 ? 2 : 3) } }
    return r.pick(sizes(n))
  },
  worst: (n) => sizes(n).reduce((a, b) => (b.drums ** b.k > a.drums ** a.k ? b : a)),

  approaches: [
    {
      id: 'take-back',
      name: 'Add strokes, take back when nothing fits',
      time: 'O(k · d^N)', space: 'O(k · N)',
      growth: false,
      cost: 'd is the number of drums, and N = dᵏ is the number of patterns. At each of the N places up to d drums may have to be tried, and nobody can promise that the first tries are good ones.',
      idea: [
        'A shortest row has no stroke to spare: each new stroke has to complete a **new** pattern. So lay one stroke after the other, and remember the patterns so far in the set `seen`.',
        '`drum` is the drum to try next. If its pattern was there before, try the one after it. If no drum is left to try, an earlier choice was wrong. Take the last stroke of `row` back and go on with the next drum there.',
        'The row starts with k − 1 times a. That is no loss: the next way shows that a shortest row can begin with any strokes you like.',
      ],
      right: 'Whenever a stroke is taken back, all ways to go on from there have been tried in vain. So no row is missed. The search stops as soon as all patterns are in `seen`, and then no stroke was wasted.',
      use: 'To see where the trouble lies. If a is tried first everywhere, it seldom has to go back. With the drums tried in a shuffled order, about half of 40 runs were still searching after five million tries, with only 2 drums and patterns of 8 strokes.',
      views: { row: { type: 'row', label: 'the row so far', index: false }, seen: { type: 'grid', label: 'all patterns' } },
      *steps({ drums, k }) {
        const { all, pat } = network(drums, k), row = Array(k - 1).fill(0), seen = new Set(), codeOf = (cells) => cells.reduce((c, x) => c * drums + x, 0)
        const state = (at, say, tone, ptone) => ({ at, say, vars: { seen: `${seen.size} of ${all}` }, row: { cells: row.map((x) => L[x]), tone }, seen: { rows: inRows(upTo(all).map(pat), drums), tone: spots({ kept: [...seen].filter((c) => !Object.values(ptone).flat().includes(c)), ...ptone }, drums) } })
        const tail = () => row.slice(row.length - k + 1)
        yield state('begin', k === 1 ? 'A pattern is a single stroke here, so each stroke completes one.' : `Write down ${word(0, k - 1, drums)} first. From now on every stroke completes a pattern: the stroke itself and the ${k === 2 ? 'one' : k - 1} before it.`, {}, {})
        let drum = 0, no = [], back = 0, tried = 0
        while (seen.size < all) {
          const code = codeOf([...tail(), drum])
          if (drum === drums) {
            const last = codeOf(row.slice(-k)), full = no.length, had = tried
            seen.delete(last)
            drum = tried = row.pop() + 1
            back++
            yield state('back', `${!had ? `Nothing fits here: ${list(no.map(pat))} ${full === 1 ? 'was' : 'were'} there before.` : full ? `${list(no.map((c) => L[c % drums]))} would make ${list(no.map(pat))} again, and ${list(upTo(had).map((c) => L[c]))} ${had === 1 ? 'was' : 'were'} tried here before.` : 'All drums were tried here.'} ${back === 1 ? 'So an earlier stroke was wrong. ' : ''}Take back the last stroke, and ${pat(last)} is free again.`, {}, { bad: no, now: [last] })
            no = []
          } else if (seen.has(code)) { no.push(code); drum++ }
          else {
            seen.add(code)
            row.push(drum)
            const again = no.map((c) => L[c % drums])
            yield state(no.length ? ['again', 'lay'] : 'lay', `${no.length ? `${list(again)} would make ${list(no.map(pat))} again. ` : ''}${tried && !no.length ? 'Now play' : 'Play'} ${L[drum]}${tried ? ' instead' : ''}: ${row.length === k ? `${k === 1 ? 'this is' : 'these strokes are'} ${pat(code)}, a new pattern` : `${pat(code)} is new`}.`, { good: upTo(k).map((i) => row.length - k + i) }, { bad: no, good: [code] })
            drum = tried = 0
            no = []
          }
        }
        yield state('end', `${all === 1 ? 'The only pattern came up' : `All ${all} patterns came up`}, with ${strokes(row.length)}. ${back ? `Strokes had to be taken back ${back === 1 ? 'once' : `${back} times`}.` : 'Here nothing had to be taken back.'}`, { good: upTo(row.length) }, { good: upTo(all) })
        return row.map((x) => L[x]).join('')
      },
      code: {
        python: `
def drum_exercise(drums, k):
    row = [0] * (k - 1)                        #@ begin
    seen = set()
    drum = 0
    while len(seen) < drums ** k:
        pattern = tuple(row[len(row) - k + 1:] + [drum])
        if drum == drums:                      #@ back
            seen.remove(tuple(row[-k:]))
            drum = row.pop() + 1
        elif pattern in seen:
            drum += 1                          #@ again
        else:
            seen.add(pattern)                  #@ lay
            row.append(drum)
            drum = 0
    return "".join(chr(97 + x) for x in row)   #@ end
`,
        js: `
function drumExercise(drums, k) {
  const row = Array(k - 1).fill(0);            //@ begin
  const seen = new Set();
  let drum = 0;
  while (seen.size < drums ** k) {
    const pattern = [...row.slice(row.length - k + 1), drum].join();
    if (drum === drums) {                      //@ back
      seen.delete(row.slice(-k).join());
      drum = row.pop() + 1;
    } else if (seen.has(pattern)) {
      drum++;                                  //@ again
    } else {
      seen.add(pattern);                       //@ lay
      row.push(drum);
      drum = 0;
    }
  }
  return row.map((x) => String.fromCharCode(97 + x)).join('');   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String drumExercise(int drums, int k) {
    StringBuilder row = new StringBuilder("a".repeat(k - 1));   //@ begin
    Set<String> seen = new HashSet<>();
    int all = 1, drum = 0;
    for (int i = 0; i < k; i++) all *= drums;
    while (seen.size() < all) {
      String pattern = row.substring(row.length() - k + 1) + (char) ('a' + drum);
      if (drum == drums) {                     //@ back
        seen.remove(row.substring(row.length() - k));
        drum = row.charAt(row.length() - 1) - 'a' + 1;
        row.setLength(row.length() - 1);
      } else if (seen.contains(pattern)) {
        drum++;                                //@ again
      } else {
        seen.add(pattern);                     //@ lay
        row.append((char) ('a' + drum));
        drum = 0;
      }
    }
    return row.toString();                     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
using namespace std;

string drumExercise(int drums, int k) {
  string row(k - 1, 'a');                      //@ begin
  unordered_set<string> seen;
  size_t all = 1;
  for (int i = 0; i < k; i++) all *= drums;
  int drum = 0;
  while (seen.size() < all) {
    string pattern = row.substr(row.size() - k + 1) + char('a' + drum);
    if (drum == drums) {                       //@ back
      seen.erase(row.substr(row.size() - k));
      drum = row.back() - 'a' + 1;
      row.pop_back();
    } else if (seen.count(pattern)) {
      drum++;                                  //@ again
    } else {
      seen.insert(pattern);                    //@ lay
      row += char('a' + drum);
      drum = 0;
    }
  }
  return row;                                  //@ end
}
`,
      },
    },
    {
      id: 'patterns-as-arrows',
      name: 'Patterns as arrows, one walk over all of them',
      time: 'O(N)', space: 'O(N)',
      growth: false,
      cost: 'N is the number of patterns. Each one is put on the walk once and taken off once. With 100,000 patterns that is 200,000 short steps.',
      idea: [
        'What may follow depends only on the last k − 1 strokes. So make each group of k − 1 strokes a **point**, and each pattern an **arrow**: aba leads from ab, its first strokes, to ba, its last ones. The best row walks along every arrow exactly once.',
        'Walk on as long as there is a free arrow. If you are stuck, take the last pattern off the `walk`, write down its last stroke, and look for a free arrow at the point before. What is written down first comes last in the row.',
        'In the code a pattern is a number: with two drums, aba is 0 · 4 + 1 · 2 + 0 = 2. Then `% points` leaves the last k − 1 strokes and `% drums` the last stroke. `used[point]` counts the arrows that were taken at a point.',
      ],
      right: 'At each point d arrows begin and d arrows end: the stroke that falls away in front can be any drum, and so can the new one. So the walk can only get stuck at the point where it began. The same is true for every loop that is added on the way back, so each loop closes and fits in at its place. All points can be reached, so no arrow is left out. And since it is a round, it could begin anywhere.',
      use: 'The method for every walk over all links. It is still right when some patterns are forbidden, as long as such a round exists.',
      views: { net: { type: 'graph', label: 'beside a point: its free drums', directed: true }, walk: { type: 'row', label: 'the walk, then the strokes written down', index: false } },
      *steps({ drums, k }) {
        const { points, all, from, to, name, pat, draw } = network(drums, k), used = Array(points).fill(0), walk = [], out = [], done = [], one = k === 1
        const state = (at, say, net, now = [], fresh = 0) => ({ at, say, net: draw((p) => upTo(drums).slice(used[p]), { kept: done, ...net }), walk: { cells: [...walk.map(pat), ...[...out].reverse()], tone: { now, good: upTo(fresh).map((i) => walk.length + i), kept: upTo(out.length - fresh).map((i) => walk.length + fresh + i) } } })
        const shown = Math.min(1, all - 1), next = upTo(drums).map((c) => to(shown) * drums + c)
        yield state([], one ? 'A pattern is a single stroke here. So the strokes before it do not matter, and there is only one point.' : `After ${pat(shown)} the next pattern begins with ${name(to(shown))}. So it can only be ${next.length > 1 ? `${next.slice(0, -1).map(pat).join(', ')} or ${pat(next.at(-1))}` : pat(next[0])}. The last ${k === 2 ? 'stroke decides' : `${k - 1} strokes decide`} that.`, { now: next, tone: { now: [to(shown)] } })
        if (points > 1) yield state([], `So each point is a group of ${strokes(k - 1)}, and each pattern an arrow: ${pat(next[0])} leads from ${name(from(next[0]))} to ${name(to(next[0]))}. A shortest row takes each arrow exactly once.`, { good: [next[0]], tone: { good: [from(next[0]), to(next[0])] } })
        yield state([], one ? `So every drum leads back to this point. The letters beside it are the drums that are still free.` : `${pat(0)} leads from ${name(0)} back to ${name(0)}. Such an arrow is not drawn. But the letters beside a point show all drums that are still free there.`, { tone: { now: [0] } })
        used[0] = 1
        walk.push(0)
        done.push(0)
        yield state('begin', `${one ? 'Play' : `Begin at ${name(0)} and play`} a, the first free drum. That is the pattern ${pat(0)}. Put it on the walk, the list of patterns so far.`, { now: [0], tone: { now: [0] } }, [0])
        let backs = 0, begins = 0
        while (walk.length) {
          const point = to(walk.at(-1))
          if (used[point] < drums) {
            const code = point * drums + used[point]++
            walk.push(code)
            done.push(code)
            yield state('go', one ? `The next free drum is ${L[code % drums]}. Put it on the walk.` : point === to(code) ? `At ${name(point)} play ${L[code % drums]}: the pattern ${pat(code)}, and the point stays the same.` : `From ${name(point)} play ${L[code % drums]}: the pattern ${pat(code)}, and on to ${name(to(code))}.`, { now: [code], tone: { now: [to(code)] } }, [walk.length - 1])
          } else {
            const off = [], follows = begins
            while (walk.length && used[to(walk.at(-1))] === drums) { const code = walk.pop(); off.push(code); out.push(L[code % drums]); begins = code }
            backs++
            const free = walk.length > 0, letters = off.map((c) => L[c % drums])
            const what = off.length === 1 ? (backs === 1 ? `So nothing can follow ${pat(off[0])}: it ends the row. Take it off the walk and write down its last stroke, ${letters[0]}.` : `But the written end goes on from there, with ${pat(follows)}. So take ${pat(off[0])} off and write its last stroke, ${letters[0]}, in front.`) : `Take ${free ? `${off.length} patterns` : off.length === all ? 'all patterns' : `the last ${off.length}`} off the walk and write ${off.length > 6 ? 'their last strokes' : `the last strokes ${letters.join(', ')}`} in front, one by one.`
            yield state('back', `${done.length === all && !free ? 'Every pattern is used.' : `Nothing is free at ${name(point)}.`} ${what}${free ? ` At ${name(to(walk.at(-1)))} ${L[used[to(walk.at(-1))]]} is still free.` : ''}`, { good: off, tone: { bad: free ? [point] : [], ...(free ? { now: [to(walk.at(-1))] } : {}) } }, [], off.length)
          }
        }
        const text = 'a'.repeat(k - 1) + [...out].reverse().join('')
        yield state('end', `${one ? 'Read it in this order' : `Put ${name(0)} in front, for the point where the walk began`}: ${text.length > 40 ? `a row of ${strokes(text.length)}` : text}. ${patterns(all)}, ${strokes(text.length)}.`, { good: done }, [], out.length)
        return text
      },
      code: {
        python: `
def drum_exercise(drums, k):
    points = drums ** (k - 1)
    used = [0] * points
    used[0] = 1
    walk, row = [0], []                        #@ begin
    while walk:
        point = walk[-1] % points
        if used[point] < drums:
            walk.append(point * drums + used[point])   #@ go
            used[point] += 1
        else:
            row.append(chr(97 + walk.pop() % drums))   #@ back
    return "a" * (k - 1) + "".join(reversed(row))      #@ end
`,
        js: `
function drumExercise(drums, k) {
  const points = drums ** (k - 1);
  const used = Array(points).fill(0);
  used[0] = 1;
  const walk = [0], row = [];                  //@ begin
  while (walk.length) {
    const point = walk[walk.length - 1] % points;
    if (used[point] < drums) {
      walk.push(point * drums + used[point]);  //@ go
      used[point]++;
    } else {
      row.push(String.fromCharCode(97 + walk.pop() % drums));   //@ back
    }
  }
  return 'a'.repeat(k - 1) + row.reverse().join('');            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String drumExercise(int drums, int k) {
    int points = 1;
    for (int i = 1; i < k; i++) points *= drums;
    int[] used = new int[points];
    used[0] = 1;
    Deque<Integer> walk = new ArrayDeque<>(List.of(0));         //@ begin
    StringBuilder row = new StringBuilder();
    while (!walk.isEmpty()) {
      int point = walk.peek() % points;
      if (used[point] < drums) {
        walk.push(point * drums + used[point]);                 //@ go
        used[point]++;
      } else {
        row.append((char) ('a' + walk.pop() % drums));          //@ back
      }
    }
    return "a".repeat(k - 1) + row.reverse();                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string drumExercise(int drums, int k) {
  int points = 1;
  for (int i = 1; i < k; i++) points *= drums;
  vector<int> used(points, 0);
  used[0] = 1;
  vector<int> walk = {0};                      //@ begin
  string row;
  while (!walk.empty()) {
    int point = walk.back() % points;
    if (used[point] < drums) {
      walk.push_back(point * drums + used[point]);   //@ go
      used[point]++;
    } else {
      row += char('a' + walk.back() % drums);        //@ back
      walk.pop_back();
    }
  }
  return string(k - 1, 'a') + string(row.rbegin(), row.rend());   //@ end
}
`,
      },
    },
    {
      id: 'a-goes-last',
      name: 'Keep drum a for last, and never go back',
      time: 'O(N)', space: 'O(N / d)',
      growth: false,
      cost: 'Each of the N patterns is one short step, and nothing is ever taken back. Only one small number is kept for each point, and there are N / d points.',
      idea: [
        'The picture is the same: the last k − 1 strokes are the point, and each pattern is an arrow. Start at aa. The walk can still end too early, if it uses up the arrows at aa while others are free elsewhere.',
        'One rule prevents that: **at every point, drum a goes last**. As long as another drum still gives a new pattern, take that one. Then the first row you play is already a right one.',
        '`left[point]` says how many drums are still free at a point. They are taken from the end of the alphabet: with 2 left it is b, with 1 left it is a. A point is a number as before, aa is 0, ab is 1, ba is 2, bb is 3.',
      ],
      right: 'Each point has as many arrows in as out, so the walk can only end at the start, and then all arrows into the start are used. Each of them is the a of its own point, and there the a goes last. So all arrows out of these points are used. The walk came in there as often as it went out, so all arrows into them are used as well. Go on like this: from any point, playing a again and again leads to the start. So the argument reaches every point, and no arrow is left.',
      use: 'The one to remember. It needs no walk to be kept, only a few lines, and you can even play by it with a pencil and a list of patterns.',
      views: { net: { type: 'graph', label: 'beside a point: its free drums', directed: true }, row: { type: 'row', label: 'the row', index: false } },
      *steps({ drums, k }) {
        const { points, all, to, name, pat, draw } = network(drums, k), left = Array(points).fill(drums), row = Array(k - 1).fill('a'), done = [], one = k === 1
        const state = (at, say, net, tone = {}) => ({ at, say, net: draw((p) => upTo(left[p]).reverse(), { kept: done, ...net }), row: { cells: row, tone } })
        let point = 0
        yield state('begin', one ? 'There is only one point, because the strokes before do not matter. Beside it are its free drums. They are taken from the left, so a goes last.' : `Write down ${name(0)} and start at this point. Beside each point are its free drums. They are taken from the left, so a goes last everywhere.`, { tone: { now: [0] } })
        while (left[point]) {
          const before = point, c = --left[point], code = point * drums + c, only = c === 0
          row.push(L[c])
          done.push(code)
          point = to(code)
          yield state(['stroke', 'go'], `${one ? '' : `At ${name(before)}: `}${only ? `only a is ${drums === 1 ? 'there' : 'left'}` : `take ${L[c]}${done.length === 1 ? ' and keep a' : ''}`}. The pattern is ${pat(code)}${one ? '' : point === before ? ', and the point stays the same' : `, and the next point is ${name(point)}`}.`.replace(/^(only|take)/, (w) => w[0].toUpperCase() + w.slice(1)), { now: [code], tone: { now: [point] } }, { now: [row.length - 1] })
        }
        yield state('stop', `At ${name(0)} nothing is free, so the walk ends. ${one || drums === 1 ? 'There is no other point, so nothing was left out.' : `Is an arrow left somewhere? The walk came back to ${name(0)} ${drums} times, and only ${drums} arrows lead there. So these are all used.`}`, { tone: { good: [0] } })
        // From the start backwards along the arrows of drum a
        let sure = new Set([0]), last = [0]
        while (sure.size < points) {
          const more = upTo(points).filter((p) => !sure.has(p) && last.includes(to(p * drums))), names = list(more.map(name)), first = last[0] === 0
          sure = new Set([...sure, ...more])
          const end = sure.size === points
          yield state([], first ? `Apart from ${pat(0)} they come from ${names}. There they are drum a, and a goes last. So nothing is free at ${more.length === 1 ? names : 'these points'} either.${end ? ' No arrow is left out.' : ''}` : `${drums === 2 && last.length === 1 ? 'Both' : 'All'} arrows out of ${list(last.map(name))} are used, so the walk came in as often, also by the a of ${names}. There a goes last too${end ? ', so no arrow is left out' : ''}.`, { now: more.map((p) => p * drums), tone: { good: [...sure].filter((p) => !more.includes(p)), now: more } })
          last = more
        }
        yield state('end', `The row is ready: ${row.length > 40 ? '' : `${row.join('')}, `}${patterns(all)} in ${strokes(row.length)}. Not one stroke was taken back.`, { good: done, tone: { good: upTo(points) } }, { good: upTo(row.length) })
        return row.join('')
      },
      code: {
        python: `
def drum_exercise(drums, k):
    points = drums ** (k - 1)
    left = [drums] * points
    row = ["a"] * (k - 1)
    point = 0                                  #@ begin
    while left[point] > 0:                     #@ stop
        left[point] -= 1
        drum = left[point]                     #@ stroke
        row.append(chr(97 + drum))
        point = (point * drums + drum) % points   #@ go
    return "".join(row)                        #@ end
`,
        js: `
function drumExercise(drums, k) {
  const points = drums ** (k - 1);
  const left = Array(points).fill(drums);
  const row = Array(k - 1).fill('a');
  let point = 0;                               //@ begin
  while (left[point] > 0) {                    //@ stop
    left[point]--;
    const drum = left[point];                  //@ stroke
    row.push(String.fromCharCode(97 + drum));
    point = (point * drums + drum) % points;   //@ go
  }
  return row.join('');                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String drumExercise(int drums, int k) {
    int points = 1;
    for (int i = 1; i < k; i++) points *= drums;
    int[] left = new int[points];
    Arrays.fill(left, drums);
    StringBuilder row = new StringBuilder("a".repeat(k - 1));
    int point = 0;                             //@ begin
    while (left[point] > 0) {                  //@ stop
      left[point]--;
      int drum = left[point];                  //@ stroke
      row.append((char) ('a' + drum));
      point = (point * drums + drum) % points; //@ go
    }
    return row.toString();                     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string drumExercise(int drums, int k) {
  int points = 1;
  for (int i = 1; i < k; i++) points *= drums;
  vector<int> left(points, drums);
  string row(k - 1, 'a');
  int point = 0;                               //@ begin
  while (left[point] > 0) {                    //@ stop
    left[point]--;
    int drum = left[point];                    //@ stroke
    row += char('a' + drum);
    point = (point * drums + drum) % points;   //@ go
  }
  return row;                                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the first drum that fits and stops when none does',
      js: `function drumExercise(drums, k) {
  const seen = new Set(); let row = 'a'.repeat(k - 1);
  for (;;) {
    const c = [...'abcdefghijklmnopqrstuvwxyz'.slice(0, drums)].find((x) => !seen.has((row + x).slice(-k)));
    if (!c) return row;
    row += c; seen.add(row.slice(-k));
  }
}`,
    },
    {
      name: 'Forgets that the row does not close to a ring',
      js: `function drumExercise(drums, k) {
  const points = drums ** (k - 1), left = Array(points).fill(drums); let row = '', point = 0;
  while (left[point] > 0) { const c = --left[point]; row += String.fromCharCode(97 + c); point = (point * drums + c) % points; }
  return row;
}`,
    },
    {
      name: 'Hangs the patterns on in alphabetical order, overlapping where it can',
      js: `function drumExercise(drums, k) { ${ALL}
  let row = '';
  for (const p of all) { if (row.includes(p)) continue; let o = Math.min(k - 1, row.length); while (!row.endsWith(p.slice(0, o))) o--; row += p.slice(o); }
  return row;
}`,
    },
    {
      name: 'Keeps a for last, but begins with the last drum',
      js: `function drumExercise(drums, k) {
  const points = drums ** (k - 1), left = Array(points).fill(drums); let point = points - 1, row = String.fromCharCode(96 + drums).repeat(k - 1);
  while (left[point] > 0) { const c = --left[point]; row += String.fromCharCode(97 + c); point = (point * drums + c) % points; }
  return row;
}`,
    },
  ],
  mistakes: [
    {
      title: 'Taking whatever fits next',
      text: 'Always the first drum that gives a new pattern: this gets stuck. With two drums and k = 3 the row ends at aaabaa. There aaa and aab are both used, and only 4 of the 8 patterns have come up.',
      wrong: 'Takes the first drum that fits and stops when none does',
      shows: { drums: 2, k: 3 },
    },
    {
      title: 'Making the row as long as the number of patterns',
      text: 'On a ring 8 strokes are enough for 8 patterns, because the end runs on into the beginning. A row has two ends. The last pattern needs k − 1 strokes behind its first one.',
      wrong: 'Forgets that the row does not close to a ring',
      shows: { drums: 2, k: 2 },
    },
    {
      title: 'Hanging on one pattern after the other',
      text: 'Going through the patterns in alphabetical order and sharing as many strokes as possible looks thrifty. With two drums and k = 3 it still takes 12 strokes, two more than needed.',
      wrong: 'Hangs the patterns on in alphabetical order, overlapping where it can',
      shows: { drums: 2, k: 3 },
    },
    {
      title: 'Making the patterns the points',
      text: 'Then the row has to visit every **point** once, and for such a walk no quick method is known. With the patterns as arrows it has to use every **arrow** once. That is the same row, but this question has a quick answer.',
    },
  ],
  questions: [
    { q: 'Why can no row be shorter?', a: 'Two different patterns cannot begin at the same stroke. So 8 patterns need 8 strokes to begin at. The last of them is a whole pattern as well, so 2 more strokes follow. In general that makes dᵏ + k − 1.' },
    { q: 'What is such a row good for?', a: 'Think of a door lock with ten keys and a code of 4 digits that has no key to confirm. Trying the codes one by one takes 40,000 presses, one row with every code only 10,003. Printed on a strip, such a row also tells a reading head where it is: k neighbouring signs come up only once.' },
    { q: 'Does it have to be drum a that goes last?', a: 'No, any drum will do, but the start has to fit: with b as the last one begin with bb. If a goes last and you begin with bb, the walk is over after 4 of the 8 patterns.' },
    { q: 'How many shortest rows are there?', a: 'With two drums there are 16 for k = 3 and 256 for k = 4. They belong together in rings: a shortest row can be closed to a ring, and every place of the ring gives another beginning. The 16 rows are 2 rings with 8 beginnings each.' },
    { q: 'Is the idea an old one?', a: 'Teachers of Indian verse know the made-up word yamatarajabhanasalagam. If you say it with its short and long syllables, its ten syllables contain all 8 patterns of three. Nobody seems to know how old it is. The rule that one drum goes last was published in 1934.' },
  ],
  related: ['walk-over-every-link-once', 'can-it-be-drawn-in-one-stroke', 'shortest-tour-over-all-links'],
}
