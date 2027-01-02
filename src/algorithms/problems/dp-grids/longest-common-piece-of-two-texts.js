const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const notes = (n) => (n === 1 ? '1 note' : `${n} notes`)
const quoted = (s) => `“${s}”`
// How many notes are equal from place i of one tune and place j of the other on
const along = (a, b, i, j) => { let size = 0; while (i + size < a.length && j + size < b.length && a[i + size] === b[j + size]) size++; return size }

export default {
  rank: 348,
  title: 'Longest common piece of two texts',
  known: ['longest common substring'],
  also: ['maximum length of a repeated subarray'],
  level: 'medium',
  tags: ['dynamic programming', 'string matching', 'matrix'],
  topics: ['dp-lcs'],
  about: 'Two texts are given. Find the longest piece that stands in both of them without a gap.',

  task: [
    'Two people hum a tune each. Somebody has written down the notes as letters from a to g, in `first` and in `second`. Both tunes seem to have a part in common, and you want to know the longest one: notes that follow each other directly, in the same order, in both tunes.',
    'Return this part as a text. If several are equally long, return the one that begins first in `first`. If the tunes have no note in common, return an empty text.',
  ],
  call: {
    name: 'sharedTune',
    takes: {
      first: { type: 'string', label: 'First tune', least: 1, upTo: 1000, most: 8, letters: 'a-g', lettersSay: 'only the notes a to g' },
      second: { type: 'string', label: 'Second tune', least: 1, upTo: 1000, most: 8, letters: 'a-g', lettersSay: 'only the notes a to g' },
    },
    gives: 'string',
  },
  examples: [
    { in: { first: 'edcga', second: 'dcgeda' }, out: 'dcg', why: '“dcg” stands in the middle of the first tune and at the beginning of the second one. The a follows in both, but in the second one there are two notes in between.' },
    { in: { first: 'fgagf', second: 'gfg' }, out: 'fg', why: '“fg” and “gf” have the same length. In the first tune “fg” begins earlier, so it is the answer.' },
    { in: { first: 'cde', second: 'gab' }, out: '', why: 'No note of one tune occurs in the other.' },
  ],
  limits: [
    { is: '1 to 1,000 notes in each tune', so: 'That makes a million pairs of places. Looking at each pair once is no problem, but walking on from each of them can cost more than 300 times as much.' },
  ],
  hints: [
    'Choose a place in each tune. How do you find out how long the tunes go on in the same way from there?',
    'If the pair of places before was equal too, you have already walked over the same notes. What could you have written down?',
    'Ask for pieces that end at a certain pair of places. How long is the piece there if you know the one that ends a note earlier in both tunes?',
  ],
  asks: {
    views: { first: { type: 'row', label: 'first' }, second: { type: 'row', label: 'second' } },
    *steps({ first, second }) {
      const draw = (say, a = [], b = [], tone = 'good') => ({ say, first: { cells: first, tone: { [tone]: a } }, second: { cells: second, tone: { [tone]: b } } })
      yield draw('Two tunes, written as letters. Which part do they have in common?')
      yield draw('“ed” is in both. The places need not be the same.', [0, 1], [3, 4], 'pair')
      yield draw('“dcg” has three notes, and in both tunes they follow each other directly.', [1, 2, 3], [0, 1, 2])
      yield draw('“dcga” is no common part. In the second tune two other notes stand before the a.', [1, 2, 3, 4], [0, 1, 2, 5], 'bad')
      yield draw('Nothing longer is in both. Return the part itself, “dcg”.', [1, 2, 3], [0, 1, 2])
    },
  },
  hidden: [
    { name: 'One note each, equal', in: { first: 'c', second: 'c' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One note each, different', in: { first: 'c', second: 'd' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Another note in between', in: { first: 'cdfdc', second: 'cdgdc' }, breaks: 'Code that allows other notes in between.', catches: ['Allows other notes in between', 'Takes the last one of several equally long parts'] },
    { name: 'One tune inside the other', in: { first: 'ace', second: 'gbacefd' }, breaks: 'Code that compares only notes at the same place.', catches: ['Compares only notes at the same place'] },
    { name: 'End of one, beginning of the other', in: { first: 'gabcd', second: 'bcdef' }, breaks: 'Code that compares only notes at the same place.', catches: ['Compares only notes at the same place'] },
    { name: 'One note again and again', in: { first: 'aaaa', second: 'aaaaaa' }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Two parts of the same length', in: { first: 'cdagfe', second: 'gfecda' }, breaks: 'Code that takes the last one of several equally long parts.', catches: ['Takes the last one of several equally long parts', 'Compares only notes at the same place'] },
    { name: 'The first try stops too early', in: { first: 'cde', second: 'cdcde' }, breaks: 'Code that looks for each note only at its first place in the second tune.', catches: ['Looks for each note only at its first place in the second tune', 'Compares only notes at the same place'] },
    { name: 'A second place further back', in: { first: 'bag', second: 'babag' }, breaks: 'Code that looks for each note only at its first place in the second tune, or that compares only notes at the same place.', catches: ['Looks for each note only at its first place in the second tune', 'Compares only notes at the same place'] },
    { name: 'Backwards', in: { first: 'abcd', second: 'dcba' }, breaks: 'Code that takes the last one of several equally long parts, or that compares only notes at the same place.', catches: ['Takes the last one of several equally long parts', 'Compares only notes at the same place'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Code that allows other notes in between, or that looks for each note only at its first place in the second tune.', catches: ['Allows other notes in between', 'Looks for each note only at its first place in the second tune', 'Takes the last one of several equally long parts', 'Compares only notes at the same place'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Walk on from every pair of places” runs out of time here in Python.', catches: ['walk-on-from-every-pair: python'], near: ['walk-on-from-every-pair: js, java'] },
  ],
  random: (r, n) => {
    const size = () => (n ? n - r.int(0, 5) : r.int(1, 8)), pool = n ? 'cdefgab' : r.pick(['cd', 'ceg', 'cdega'])
    return { first: r.word(size(), pool), second: r.word(size(), pool) }
  },
  worst: (n) => ({ first: `${'c'.repeat(n - 1)}d`, second: `${'c'.repeat(n - 1)}e` }),

  approaches: [
    {
      id: 'walk-on-from-every-pair',
      name: 'Walk on from every pair of places',
      time: 'O(n · m · min(n, m))', space: 'O(1)',
      cost: 'n and m are the lengths of the two tunes. There are n · m pairs of places to start from, and from each one the walk can go on to the end of the shorter tune.',
      idea: [
        'Put one finger on a note of the first tune and another one on a note of the second. As long as both notes are equal, move both fingers one note further and count.',
        'Do that from every pair of places and keep the longest part that was found. Only a longer one replaces it, so of equal ones the first stays.',
      ],
      right: 'The longest common part begins somewhere in the first tune and somewhere in the second. This pair of places is among those that are tried, and from there the fingers walk over the whole part. No walk can count too much, because it stops at the first difference.',
      use: 'For short texts, or when the texts hardly have anything in common, for then nearly every walk ends at once.',
      views: { first: { type: 'row', label: 'first' }, second: { type: 'row', label: 'second' } },
      *steps({ first, second }) {
        const n = first.length, m = second.length, read = new Map()
        let best = '', compared = 0
        const draw = (at, say, a = {}, b = {}) => ({ at, say, vars: { best: quoted(best) }, first: { cells: first, tone: a }, second: { cells: second, tone: b } })
        yield draw('begin', `One finger on each tune, ${n * m} pairs of places to start from. Where the two notes differ the walk ends at once. The others are shown here.`)
        for (const i of upTo(n)) {
          let hit = false
          for (const j of upTo(m)) {
            const size = along(first, second, i, j), stop = i + size < n && j + size < m
            compared += size + (stop ? 1 : 0)
            for (const k of upTo(size + (stop ? 1 : 0))) read.set(`${i + k},${j + k}`, (read.get(`${i + k},${j + k}`) ?? 0) + 1)
            if (!size) continue
            hit = true
            const piece = first.slice(i, i + size), more = size > best.length, known = i && j && first[i - 1] === second[j - 1], a = upTo(size).map((k) => i + k), b = upTo(size).map((k) => j + k)
            if (more) best = piece
            const end = stop ? `then ${first[i + size]} and ${second[j + size]} differ` : 'then a tune is at its end'
            yield draw(more ? ['along', 'keep'] : 'along', `From places ${i} and ${j}: ${spoken([...piece].slice(0, 5))}${size > 5 ? ' and so on' : ''} ${size > 1 ? 'are' : 'is'} equal, ${end}. ${known ? 'These notes were read before, from one place further left.' : more ? `${size > 1 ? 'So far the longest' : 'So far the best'}: ${quoted(best)}.` : 'Not longer than the best.'}`,
              { [known ? 'pair' : more ? 'good' : 'now']: a, bad: stop ? [i + size] : [] }, { [known ? 'pair' : more ? 'good' : 'now']: b, bad: stop ? [j + size] : [] })
          }
          if (!hit && n < 7) yield draw('along', `The ${first[i]} at place ${i} is nowhere in the second tune. Every walk ends at once.`, { gone: [i] })
        }
        const most = [...read].reduce((x, y) => (y[1] > x[1] ? y : x)), [i, j] = most[0].split(',').map(Number), at = first.indexOf(best), to = second.indexOf(best)
        yield draw('end', `${best ? `The longest is ${quoted(best)}` : 'Nothing in common, so the text is empty'}. ${compared} comparisons for ${n * m} pairs of notes.${most[1] > 1 ? ` The ${first[i]} at ${i} and the ${second[j]} at ${j} were compared ${most[1]} times.` : ''}`, { good: best ? upTo(best.length).map((k) => at + k) : [] }, { good: best ? upTo(best.length).map((k) => to + k) : [] })
        return best
      },
      code: {
        python: `
def shared_tune(first, second):
    best = ""                                            #@ begin
    for i in range(len(first)):
        for j in range(len(second)):
            size = 0
            while (i + size < len(first) and j + size < len(second)
                   and first[i + size] == second[j + size]):   #@ along
                size += 1                                #@ along
            if size > len(best):
                best = first[i:i + size]                 #@ keep
    return best                                          #@ end
`,
        js: `
function sharedTune(first, second) {
  let best = '';                                         //@ begin
  for (let i = 0; i < first.length; i++) {
    for (let j = 0; j < second.length; j++) {
      let size = 0;
      while (i + size < first.length && j + size < second.length
        && first[i + size] === second[j + size]) {       //@ along
        size++;                                          //@ along
      }
      if (size > best.length) best = first.slice(i, i + size);   //@ keep
    }
  }
  return best;                                           //@ end
}
`,
        java: `
class Solution {
  static String sharedTune(String first, String second) {
    String best = "";                                    //@ begin
    for (int i = 0; i < first.length(); i++) {
      for (int j = 0; j < second.length(); j++) {
        int size = 0;
        while (i + size < first.length() && j + size < second.length()
            && first.charAt(i + size) == second.charAt(j + size)) {   //@ along
          size++;                                        //@ along
        }
        if (size > best.length()) best = first.substring(i, i + size);   //@ keep
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string sharedTune(const string& first, const string& second) {
  string best;                                           //@ begin
  for (size_t i = 0; i < first.size(); i++) {
    for (size_t j = 0; j < second.size(); j++) {
      size_t size = 0;
      while (i + size < first.size() && j + size < second.size()
          && first[i + size] == second[j + size]) {      //@ along
        size++;                                          //@ along
      }
      if (size > best.size()) best = first.substr(i, size);   //@ keep
    }
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'length-that-ends-at-each-pair',
      name: 'Length that ends at each pair of places',
      time: 'O(n · m)', space: 'O(n · m)', growth: false,
      cost: 'n and m are the lengths of the two tunes. The table has one entry for each pair of places, and each entry needs a single look at a finished one.',
      idea: [
        'Turn the question round: not how far it goes on from here, but how long it has been going well up to here. The entry for two places says how many notes the longest common part has that ends with exactly these two notes.',
        'If the two notes differ, no common part ends here, so the entry is 0. If they are equal, it is one more than the entry for the two notes before them. That one stands diagonally above on the left.',
        'The largest entry says how long the answer is, and its row says where the part ends in the first tune.',
      ],
      right: 'A common part that ends at two equal notes is that note alone, or the note behind a common part that ends one place earlier in both tunes. Nothing else can matter, since no gap is allowed. The entries to the left and above would move only one of the fingers, and that would leave a gap.',
      use: 'The usual answer. If only the length is wanted, one row at a time is enough. In the table you also see all other common parts, each as a slanting line of growing numbers.',
      views: { ends: { type: 'grid', label: 'ends: notes in the part that ends here' } },
      *steps({ first, second }) {
        const n = first.length, m = second.length, ends = upTo(n).map(() => Array(m).fill(''))
        let size = 0, end = 0, told = false, full = 0
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars: { ...vars, size, end }, ends: { rows: ends, left: [...first], top: [...second], tone, arrows } })
        yield draw('begin', 'An entry says how many notes the longest common part has that ends with exactly these two notes. On the left the first tune, above the second.', {})
        for (const i of upTo(n)) {
          const hits = upTo(m).filter((j) => first[i] === second[j]), rest = upTo(m).filter((j) => first[i] !== second[j])
          for (const j of rest) ends[i][j] = 0
          if (rest.length) yield draw('differ', hits.length ? `Row ${first[i]}: ${i ? 'all notes but' : 'the notes other than'} ${first[i]} get a 0. ${i ? 'No common part ends there.' : 'With two different notes at the end there is no common part.'}` : `Row ${first[i]}: the second tune has no ${first[i]}, so no common part ends here. Only 0.`, { i }, { gone: rest.map((j) => [i, j]) })
          const each = hits.length < 4 && full + hits.length < 13
          for (const j of hits) {
            const before = i && j ? ends[i - 1][j - 1] : 0, x = first[i]
            ends[i][j] = before + 1
            const more = before + 1 > size
            if (more) { size = before + 1; end = i + 1 }
            if (!each) continue
            full++
            const why = !i || !j ? 'Nothing stands before one of them, so the part has 1 note.'
              : before ? `The part that ends one note earlier in both has ${notes(before)}: ${before} + 1 = ${before + 1}.${told ? '' : ' Any other entry would leave a gap.'}`
                : `The notes before them, ${first[i - 1]} and ${second[j - 1]}, differ. So a new part begins: 0 + 1 = 1.`
            if (before) told = true
            yield draw(more ? ['equal', 'best'] : 'equal', `${x} and ${x} are equal. ${why}`, { i, j }, { good: [[i, j]], pair: i && j ? [[i - 1, j - 1]] : [] }, i && j ? [[[i - 1, j - 1], [i, j]]] : [])
          }
          if (!each) yield draw(['equal', 'best'], `Row ${first[i]}: ${hits.length === m ? 'every note' : `${hits.length} notes`} of the second tune ${hits.length === m ? 'is' : 'are'} equal to it. Each entry is one more than the one diagonally above. The longest so far: ${size}.`, { i }, { good: hits.map((j) => [i, j]), pair: i ? hits.filter((j) => j).map((j) => [i - 1, j - 1]) : [] })
        }
        const piece = first.slice(end - size, end)
        if (size) {
          const col = ends[end - 1].indexOf(size), way = upTo(size).map((k) => [end - 1 - k, col - k])
          yield draw('end', `The largest entry is ${size}, in the row of ${first[end - 1]}. ${size > 1 ? `Go diagonally back from there, ${size} rows in all: the first tune has ${quoted(piece)} there.` : `So the part is this one note, ${quoted(piece)}.`}`, {}, { good: way }, way.slice(1).map((p, k) => [way[k], p]))
        } else yield draw('end', 'All entries are 0. The tunes have nothing in common, so the answer is an empty text.', {})
        return piece
      },
      code: {
        python: `
def shared_tune(first, second):
    size = end = 0
    ends = [[0] * len(second) for _ in first]            #@ begin
    for i in range(len(first)):
        for j in range(len(second)):
            if first[i] != second[j]:
                continue                                 #@ differ
            before = ends[i - 1][j - 1] if i > 0 and j > 0 else 0
            ends[i][j] = before + 1                      #@ equal
            if ends[i][j] > size:
                size, end = ends[i][j], i + 1            #@ best
    return first[end - size:end]                         #@ end
`,
        js: `
function sharedTune(first, second) {
  let size = 0, end = 0;
  const ends = [...first].map(() => new Array(second.length).fill(0));   //@ begin
  for (let i = 0; i < first.length; i++) {
    for (let j = 0; j < second.length; j++) {
      if (first[i] !== second[j]) continue;              //@ differ
      const before = i > 0 && j > 0 ? ends[i - 1][j - 1] : 0;
      ends[i][j] = before + 1;                           //@ equal
      if (ends[i][j] > size) {
        size = ends[i][j];                               //@ best
        end = i + 1;
      }
    }
  }
  return first.slice(end - size, end);                   //@ end
}
`,
        java: `
class Solution {
  static String sharedTune(String first, String second) {
    int size = 0, end = 0;
    int[][] ends = new int[first.length()][second.length()];   //@ begin
    for (int i = 0; i < first.length(); i++) {
      for (int j = 0; j < second.length(); j++) {
        if (first.charAt(i) != second.charAt(j)) continue;   //@ differ
        int before = i > 0 && j > 0 ? ends[i - 1][j - 1] : 0;
        ends[i][j] = before + 1;                         //@ equal
        if (ends[i][j] > size) {
          size = ends[i][j];                             //@ best
          end = i + 1;
        }
      }
    }
    return first.substring(end - size, end);             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string sharedTune(const string& first, const string& second) {
  int n = first.size(), m = second.size(), size = 0, end = 0;
  vector<vector<int>> ends(n, vector<int>(m, 0));        //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = 0; j < m; j++) {
      if (first[i] != second[j]) continue;               //@ differ
      int before = i > 0 && j > 0 ? ends[i - 1][j - 1] : 0;
      ends[i][j] = before + 1;                           //@ equal
      if (ends[i][j] > size) {
        size = ends[i][j];                               //@ best
        end = i + 1;
      }
    }
  }
  return first.substr(end - size, size);                 //@ end
}
`,
      },
    },
    {
      id: 'slide-one-along-the-other',
      name: 'Slide one tune along the other',
      time: 'O(n · m)', space: 'O(1)', growth: false,
      cost: 'n and m are the lengths of the two tunes. There are n + m − 1 ways to lay one over the other, and all of them together bring each pair of notes on top of each other exactly once.',
      idea: [
        'An entry of the table only ever looks at the one diagonally above. So each slanting line can be worked out alone, and a single number is enough: how many notes in a row were equal up to here.',
        'A slanting line is nothing but one way to lay the second tune over the first. Slide it along place by place. For each position go once from left to right: count up at equal notes, back to 0 at different ones.',
        'The positions do not come in the order of the first tune. So an equally long part also counts if it ends further left.',
      ],
      right: 'In a common part both tunes run side by side with a fixed shift. For exactly this shift the notes of the part lie on top of each other, and the count grows with each of them. All shifts at which the tunes touch are tried, so no part is missed.',
      use: 'When the texts are long and memory is short, or if you only care about certain shifts, for instance two recordings that start nearly together.',
      views: { laid: { type: 'grid', label: 'laid over each other, below: equal in a row' } },
      *steps({ first, second }) {
        const n = first.length, m = second.length
        let size = 0, end = 0
        const draw = (at, say, vars, shift, runs, tone = {}) => ({ at, say, vars: { ...vars, size, end }, laid: { rows: [[...first], upTo(n).map((i) => second[i + shift] ?? ''), runs], left: ['1st', '2nd', 'run'], tone } })
        yield draw('begin', `The upper tune stays, the lower one slides from right to left. At the start only its first note, ${second[0]}, lies below the last ${first[n - 1]}.`, {}, 1 - n, Array(n).fill(''))
        for (let shift = 1 - n; shift < m; shift++) {
          const runs = Array(n).fill('')
          let run = 0, more = false
          for (const i of upTo(n)) {
            if (i + shift < 0 || i + shift >= m) continue
            run = first[i] === second[i + shift] ? run + 1 : 0
            runs[i] = run
            if (run > size || (run && run === size && i + 1 < end)) { size = run; end = i + 1; more = true }
          }
          const hits = upTo(n).filter((i) => runs[i]), top = Math.max(0, ...hits.map((i) => runs[i])), over = upTo(n).filter((i) => runs[i] !== '')
          const where = shift === 1 - n ? 'The first position.' : 'One place further left.', cells = (is, row) => is.map((i) => [row, i])
          yield draw(hits.length ? (more ? ['equal', 'best'] : 'equal') : 'differ', !hits.length ? `${where} ${over.length > 1 ? `${over.length} pairs of notes, and none of them is equal` : 'One pair of notes, and they differ'}. The count stays 0.`
            : `${where} ${hits.length === 1 ? `Only ${first[hits[0]]} lies on ${first[hits[0]]}` : `${hits.length} notes lie on equal ones`}, at most ${top} in a row. ${more ? `That is the best so far: ${quoted(first.slice(end - size, end))}.` : 'That is no better than before.'}`,
            { shift, run: top }, shift, runs, { [more ? 'good' : 'pair']: [...cells(hits, 0), ...cells(hits, 1), ...cells(hits, 2)], gone: [0, 1, 2].flatMap((row) => cells(over.filter((i) => !runs[i]), row)) })
        }
        const piece = first.slice(end - size, end)
        yield draw('end', size ? `All ${n + m - 1} positions were tried. The longest count was ${size}, and it ended at place ${end - 1} of the first tune: ${quoted(piece)}.` : `All ${n + m - 1} positions were tried, and no two notes were equal. The answer is an empty text.`, {}, m, Array(n).fill(''), { good: upTo(size).map((k) => [0, end - 1 - k]) })
        return piece
      },
      code: {
        python: `
def shared_tune(first, second):
    n, m = len(first), len(second)
    size = end = 0                               #@ begin
    for shift in range(1 - n, m):
        run = 0
        for i in range(max(0, -shift), min(n, m - shift)):
            if first[i] != second[i + shift]:
                run = 0                          #@ differ
                continue
            run += 1                             #@ equal
            if run > size or (run == size and i + 1 < end):
                size, end = run, i + 1           #@ best
    return first[end - size:end]                 #@ end
`,
        js: `
function sharedTune(first, second) {
  const n = first.length, m = second.length;
  let size = 0, end = 0;                         //@ begin
  for (let shift = 1 - n; shift < m; shift++) {
    let run = 0;
    for (let i = Math.max(0, -shift); i < Math.min(n, m - shift); i++) {
      if (first[i] !== second[i + shift]) {
        run = 0;                                 //@ differ
        continue;
      }
      run++;                                     //@ equal
      if (run > size || (run === size && i + 1 < end)) {
        size = run;                              //@ best
        end = i + 1;
      }
    }
  }
  return first.slice(end - size, end);           //@ end
}
`,
        java: `
class Solution {
  static String sharedTune(String first, String second) {
    int n = first.length(), m = second.length();
    int size = 0, end = 0;                       //@ begin
    for (int shift = 1 - n; shift < m; shift++) {
      int run = 0;
      for (int i = Math.max(0, -shift); i < Math.min(n, m - shift); i++) {
        if (first.charAt(i) != second.charAt(i + shift)) {
          run = 0;                               //@ differ
          continue;
        }
        run++;                                   //@ equal
        if (run > size || (run == size && i + 1 < end)) {
          size = run;                            //@ best
          end = i + 1;
        }
      }
    }
    return first.substring(end - size, end);     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string sharedTune(const string& first, const string& second) {
  int n = first.size(), m = second.size();
  int size = 0, end = 0;                         //@ begin
  for (int shift = 1 - n; shift < m; shift++) {
    int run = 0;
    for (int i = max(0, -shift); i < min(n, m - shift); i++) {
      if (first[i] != second[i + shift]) {
        run = 0;                                 //@ differ
        continue;
      }
      run++;                                     //@ equal
      if (run > size || (run == size && i + 1 < end)) {
        size = run;                              //@ best
        end = i + 1;
      }
    }
  }
  return first.substr(end - size, size);         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Allows other notes in between',
      js: `
function sharedTune(first, second) {
  let row = new Array(second.length + 1).fill('');
  for (const x of first) {
    const next = [''];
    for (let j = 0; j < second.length; j++) {
      const longer = row[j + 1].length >= next[j].length ? row[j + 1] : next[j];
      next.push(x === second[j] ? row[j] + x : longer);
    }
    row = next;
  }
  return row[second.length];
}
`,
    },
    {
      name: 'Looks for each note only at its first place in the second tune',
      js: `
function sharedTune(first, second) {
  let best = '';
  for (let i = 0; i < first.length; i++) {
    const j = second.indexOf(first[i]);
    if (j < 0) continue;
    let size = 0;
    while (i + size < first.length && first[i + size] === second[j + size]) size++;
    if (size > best.length) best = first.slice(i, i + size);
  }
  return best;
}
`,
    },
    {
      name: 'Takes the last one of several equally long parts',
      js: `
function sharedTune(first, second) {
  let best = '';
  for (let i = 0; i < first.length; i++) {
    for (let j = 0; j < second.length; j++) {
      let size = 0;
      while (i + size < first.length && first[i + size] === second[j + size]) size++;
      if (size >= best.length && size > 0) best = first.slice(i, i + size);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Compares only notes at the same place',
      js: `
function sharedTune(first, second) {
  let best = '', run = '';
  for (let i = 0; i < first.length; i++) {
    run = first[i] === second[i] ? run + first[i] : '';
    if (run.length > best.length) best = run;
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting gaps in', text: 'If the notes differ and you take over the larger neighbour, you answer another question: the longest common subsequence. Here an entry has to go back to 0 at every difference.', wrong: 'Allows other notes in between', shows: { first: 'cde', second: 'cge' } },
    { title: 'Only the first place of a note', text: 'A note can occur several times in the second tune. The longest part may begin at its second or third place, so all of them have to be tried.', wrong: 'Looks for each note only at its first place in the second tune', shows: { first: 'ab', second: 'aab' } },
    { title: 'Replacing the best too soon', text: 'With “at least as long” instead of “longer” a later part takes the place of an earlier one. Read in the task which of several equal answers is wanted.', wrong: 'Takes the last one of several equally long parts', shows: { first: 'ab', second: 'bfa' } },
    { title: 'Not sliding at all', text: 'The common part may lie at the beginning of one tune and at the end of the other. Comparing place 0 with place 0 and so on is only one of many positions.', wrong: 'Compares only notes at the same place', shows: { first: 'fg', second: 'gf' } },
  ],
  questions: [
    { q: 'What is the difference to the longest common subsequence?', a: 'There you may cross out notes in between, here not. In the table this is one line: at two different notes the subsequence takes over the larger neighbour, the common piece begins again with 0. Therefore its answer is the largest entry and not the last one.' },
    { q: 'Why does the entry count backwards from its place and not forwards?', a: 'Both work. With pieces that end here, all needed entries lie above, and the table can be filled in the order in which you read. With pieces that begin here you would have to fill it from the last note to the first.' },
    { q: 'Can one row of the table be enough?', a: 'Yes, each row needs only the one above. With a single row go from right to left, so that the entry on the left still belongs to the row above when you need it.' },
    { q: 'Is there anything faster than n · m?', a: 'Yes. A suffix automaton or a suffix array finds the piece in about n + m steps. Both are a good deal longer to write. Another way guesses the length by halving and looks up all pieces of that length by a hash value.' },
  ],
  related: ['longest-common-subsequence', 'longest-common-beginning-of-words', 'find-a-word-in-a-text'],
}
