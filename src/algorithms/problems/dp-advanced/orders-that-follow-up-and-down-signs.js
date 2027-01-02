const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const add = (xs) => xs.reduce((a, b) => a + b, 0)
const WAY = { U: 'up', D: 'down' }
// A new last note with `lower` notes below it: whatever is as high or higher moves up by one.
const push = (tune, lower) => [...tune.map((x) => (x > lower ? x + 1 : x)), lower + 1]
const lowerOf = (tune) => tune.at(-1) - 1
const fits = (tune, signs) => [...signs].every((s, i) => i + 1 >= tune.length || (tune[i + 1] > tune[i]) === (s === 'U'))
const tunesOf = (signs) => [...signs].reduce((all, _, i) => all.flatMap((tune) => range(0, i + 2).map((x) => push(tune, x))).filter((tune) => fits(tune, signs)), [[1]])
// Row m: tunes with m + 1 notes, by the number of notes that are lower than the last one
const rowsFor = (signs) => [...signs].reduce((rows, s) => { const old = rows.at(-1); return [...rows, range(0, old.length + 1).map((x) => add(s === 'U' ? old.slice(0, x) : old.slice(x)))] }, [[1]])
// The bars stay in their places and only grow, so each keeps its own name
const notes = (tune, tone = {}) => ({ cells: tune, ids: tune.map((_, i) => `note${i}`), tone })
const TUNE = { type: 'row', label: 'the tune, a higher bar is a higher note', bars: true, index: false }

export default {
  rank: 745,
  title: 'Orders that follow up and down signs',
  known: ['Entringer numbers', 'zigzag permutation', 'descents of a permutation'],
  also: ['valid permutations for di sequence', 'di sequence', 'up down permutations', 'alternating permutations'],
  level: 'hard',
  sections: ['dp-sequences'],
  tags: ['dynamic programming', 'counting', 'prefix sums', 'combinations'],
  topics: [],
  about: 'A music box plays each note once. You only remember where the tune went up and where it went down. How many tunes can it have been?',

  task: [
    'A music box has some notes, all of different height, and plays each of them exactly once. Nobody knows the tune any more. Somebody only remembers where it went up and where it went down.',
    'The text `signs` holds this: U says that the next note was higher than the one before it, D that it was lower. A tune has one note more than there are signs. How many tunes fit? The number soon gets long, so return only its last four digits, as a number: the remainder after dividing by 10,000.',
  ],
  call: {
    name: 'countTunes',
    takes: { signs: { type: 'string', label: 'Signs, U or D', letters: 'DU', lettersSay: 'only the letters U and D', least: 1, upTo: 1000, most: 5 } },
    gives: 'int',
  },
  examples: [
    { in: { signs: 'UDU' }, out: 5, why: 'With the notes 1 to 4: 1 3 2 4, 1 4 2 3, 2 3 1 4, 2 4 1 3 and 3 4 1 2.' },
    { in: { signs: 'UDDU' }, out: 11, why: 'Five notes have 120 orders, and 11 of them go up, down, down and up.' },
    { in: { signs: 'UUD' }, out: 3, why: 'The highest note stands in the third place. Any of the other three can come last, and the two that are left go up.' },
    { in: { signs: 'UUU' }, out: 1, why: 'The tune only goes up, so the notes come in order.' },
  ],
  limits: [
    { is: '1 to 1,000 signs', so: 'Only 15 signs, in turn up and down, already have more than 19 billion tunes.' },
  ],
  hints: [
    'Write a tune from left to right. After three notes, what do you have to know about them to judge the fourth one?',
    'Imagine the height of a note is not fixed yet, only which of two notes is higher. A new last note can then push itself in at every height.',
    'Count the tunes by one number: how many of their notes are lower than the last one. Which old numbers lead to a new one if the sign says up?',
  ],
  asks: {
    views: { tune: TUNE },
    *steps({ signs }) {
      const n = signs.length + 1, count = tunesOf(signs).length, all = range(0, n)
      yield { say: `The tune went ${spoken([...signs].map((s) => WAY[s]))}: ${signs}. That makes ${n} notes, 1 is the lowest and ${n} the highest.`, tune: notes([1, 3, 2, 4]) }
      yield { say: '1 3 2 4 fits. From 1 to 3 it goes up, from 3 to 2 down, and from 2 to 4 up again.', tune: notes([1, 3, 2, 4], { good: all }) }
      yield { say: '3 4 1 2 fits as well. How far it goes up or down does not matter.', tune: notes([3, 4, 1, 2], { good: all }) }
      yield { say: '1 2 4 3 does not fit. The second sign says down, but from 2 to 4 the tune goes up.', tune: notes([1, 2, 4, 3], { bad: [1, 2] }) }
      yield { say: '1 4 1 4 follows the signs, but it plays two notes twice and leaves out 2 and 3. That does not count.', tune: notes([1, 4, 1, 4], { bad: all }) }
      yield { say: `In all ${count} tunes fit. Return this number.`, tune: notes([2, 4, 1, 3], { good: all }) }
    },
  },
  hidden: [
    { name: 'One sign up', in: { signs: 'U' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One sign down', in: { signs: 'D' }, breaks: 'Code that forgets that the old note moves up when a new one comes in below.', catches: ['Forgets that the old note moves up when a new one comes in below'] },
    { name: 'Only down', in: { signs: 'DDDD' }, breaks: 'Code that forgets that the old note moves up when a new one comes in below.', catches: ['Forgets that the old note moves up when a new one comes in below'] },
    { name: 'Up and then down', in: { signs: 'UUDD' }, breaks: 'Code that forgets which notes go to the left of the highest one.', catches: ['Lets a note sound twice', 'Forgets that the old note moves up when a new one comes in below', 'Forgets which notes go to the left of the highest one', 'Only counts tunes that end with the highest or the lowest note'] },
    { name: 'Down and then up', in: { signs: 'DDU' }, breaks: 'Code that lets a note sound twice.', catches: ['Lets a note sound twice', 'Forgets that the old note moves up when a new one comes in below', 'Only counts tunes that end with the highest or the lowest note'] },
    { name: 'In turn, five signs', in: { signs: 'UDUDU' }, breaks: 'Code that only counts tunes that end with the highest or the lowest note.', catches: ['Lets a note sound twice', 'Forgets that the old note moves up when a new one comes in below', 'Forgets which notes go to the left of the highest one', 'Only counts tunes that end with the highest or the lowest note'] },
    { name: 'Eight signs without a pattern', in: { signs: 'DUUDDDUD' }, breaks: 'Code that forgets which notes go to the left of the highest one, or that lets a note sound twice.', catches: ['Lets a note sound twice', 'Forgets that the old note moves up when a new one comes in below', 'Forgets which notes go to the left of the highest one', 'Only counts tunes that end with the highest or the lowest note'] },
    { name: 'In turn, eight signs', in: { signs: 'DUDUDUDU' }, breaks: 'Code that only counts tunes that end with the highest or the lowest note, or that forgets which notes go to the left of the highest one.', catches: ['Lets a note sound twice', 'Forgets that the old note moves up when a new one comes in below', 'Forgets which notes go to the left of the highest one', 'Only counts tunes that end with the highest or the lowest note'] },
    { name: 'The first count with five digits', in: { signs: 'UDUDUDUDU' }, breaks: 'Code that lets a note sound twice, or that only counts tunes that end with the highest or the lowest note.', catches: ['Lets a note sound twice', 'Forgets that the old note moves up when a new one comes in below', 'Forgets which notes go to the left of the highest one', 'Only counts tunes that end with the highest or the lowest note'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Write every tune, note by note” runs out of time here.', catches: ['write-every-tune', 'Lets a note sound twice', 'Forgets that the old note moves up when a new one comes in below', 'Only counts tunes that end with the highest or the lowest note'], near: ['lower-notes-than-the-last: python'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Write every tune, note by note” runs out of time here.', catches: ['write-every-tune', 'Lets a note sound twice', 'Forgets that the old note moves up when a new one comes in below', 'Only counts tunes that end with the highest or the lowest note'], near: ['lower-notes-than-the-last: python'] },
  ],
  random: (r, n) => ({ signs: r.word(n ?? r.int(1, 5), 'UD') }),
  worst: (n) => ({ signs: 'UD'.repeat(n).slice(0, n) }),

  approaches: [
    {
      id: 'write-every-tune',
      name: 'Write every tune, note by note',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'n is the number of notes. There are 1 · 2 · 3 · … · n orders, written n!. The signs rule many of them out early, but of 16 notes in turn up and down still 19 billion are left.',
      idea: [
        'Begin with any note. Then look at the sign: for U try every free note that is higher than the last one, for D every free note that is lower. Go on like this with the next sign.',
        'If no note fits, go back and try another one. If all notes are used, one more tune is found.',
      ],
      right: 'Each new note is free, so none sounds twice, and it follows the sign before it. So every tune that is finished fits. And since all notes that fit are tried in every place, each fitting tune comes up once.',
      use: 'For up to about ten notes, when you want to hear the tunes, and to check the table.',
      views: { tune: TUNE, found: { type: 'items', label: 'tunes that fit' } },
      *steps({ signs }) {
        const n = signs.length + 1, found = []
        const cut = (xs) => (xs.length > 10 ? [`${xs.length - 9} more`, ...xs.slice(-9)] : [...xs])
        const draw = (at, say, tune, tone) => ({ at, say, vars: { found: found.length }, tune: notes(tune, tone), found: { cells: cut(found), tone: { good: tone.good && found.length ? [cut(found).length - 1] : [] } } })
        yield draw('next', `Begin with the lowest note, the 1. The first sign is ${signs[0]}, so the next note has to be ${signs[0] === 'U' ? 'higher' : 'lower'}.`, [1], { now: [0] })
        function* play(tune) {
          const last = tune.length - 1, sign = signs[last]
          if (tune.length === n) {
            found.push(tune.join(' '))
            yield draw('full', `${tune.join(' ')}: ${spoken([...signs].map((s) => WAY[s]))}, as it should be. That is tune ${found.length}.`, tune, { good: range(0, n) })
            return
          }
          const free = range(1, n + 1).filter((x) => !tune.includes(x)), next = free.filter((x) => (x > tune[last]) === (sign === 'U'))
          if (!next.length) yield draw('next', `After ${tune.join(' ')} it has to go ${WAY[sign]}. Free ${free.length === 1 ? 'is' : 'are'} ${spoken(free)}, and ${free.length === 1 ? 'that is not' : 'none is'} ${sign === 'U' ? 'higher' : 'lower'} than ${tune[last]}. Go back.`, tune, { bad: [last] })
          for (const x of next) yield* play([...tune, x])
        }
        for (const x of range(1, n + 1)) yield* play([x])
        yield { at: 'end', say: `All beginnings are tried. ${found.length === 1 ? '1 tune fits' : `${found.length} tunes fit`}.`, vars: { found: found.length }, found: { cells: cut(found), tone: { good: range(0, cut(found).length) } } }
        return found.length
      },
      code: {
        python: `
def count_tunes(signs):
    size = len(signs) + 1
    tune = []

    def fits(note):
        if note in tune:
            return False
        return not tune or (note > tune[-1]) == (signs[len(tune) - 1] == 'U')

    def play():
        if len(tune) == size:
            return 1                                 #@ full
        count = 0
        for note in range(1, size + 1):
            if fits(note):                           #@ next
                tune.append(note)
                count += play()
                tune.pop()
        return count

    return play() % 10_000                           #@ end
`,
        js: `
function countTunes(signs) {
  const size = signs.length + 1, tune = [];

  function fits(note) {
    if (tune.includes(note)) return false;
    if (!tune.length) return true;
    return (note > tune[tune.length - 1]) === (signs[tune.length - 1] === 'U');
  }

  function play() {
    if (tune.length === size) return 1;              //@ full
    let count = 0;
    for (let note = 1; note <= size; note++) {
      if (fits(note)) {                              //@ next
        tune.push(note);
        count += play();
        tune.pop();
      }
    }
    return count;
  }

  return play() % 10000;                             //@ end
}
`,
        java: `
class Solution {
  static int countTunes(String signs) {
    int size = signs.length() + 1;
    return play(signs, 0, 0, new boolean[size + 1]) % 10000;   //@ end
  }

  static int play(String signs, int played, int last, boolean[] used) {
    if (played > signs.length()) return 1;           //@ full
    int count = 0;
    for (int note = 1; note < used.length; note++) {
      if (used[note]) continue;
      if (played == 0 || (note > last) == (signs.charAt(played - 1) == 'U')) {  //@ next
        used[note] = true;
        count += play(signs, played + 1, note, used);
        used[note] = false;
      }
    }
    return count;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int play(const string& signs, int played, int last, vector<bool>& used) {
  if (played > (int)signs.size()) return 1;          //@ full
  int count = 0;
  for (int note = 1; note < (int)used.size(); note++) {
    if (used[note]) continue;
    if (played == 0 || (note > last) == (signs[played - 1] == 'U')) {   //@ next
      used[note] = true;
      count += play(signs, played + 1, note, used);
      used[note] = false;
    }
  }
  return count;
}

int countTunes(string signs) {
  vector<bool> used(signs.size() + 2, false);
  return play(signs, 0, 0, used) % 10000;            //@ end
}
`,
      },
    },
    {
      id: 'lower-notes-than-the-last',
      name: 'Only count what is lower than the last note',
      time: 'O(n³)', space: 'O(n)',
      cost: 'n is the number of notes. There is a cell for each number of notes and each place of the last one, and each cell adds up at most n others. For 1,000 signs these are about 170 million additions.',
      idea: [
        'Do not give the notes a fixed height yet. Only say which one is higher. Then a new last note can push itself in at every height: below all others, between any two, or above all. Those above it move up by one. The ups and downs before it stay as they are.',
        'For the next sign only one thing counts: where the last note stands among the others. Call `lower` the number of notes that are lower than it. All tunes with the same `lower` can go on in the same way, so count them together.',
        'If the new note goes up, the old last note is one of its lower notes. If it goes down, the old one is not among them. So each new cell is the sum of the old cells on one side: for U those with fewer than `lower` notes below, for D those with `lower` or more.',
      ],
      right: 'Take the last note away from a tune and close the gap: a tune with one note less is left, and it follows the signs before. The other way round, this shorter tune and the number `lower` give back exactly one tune. So each tune is counted in one cell, and it comes from one cell of the row before.',
      use: 'When the rule for the next note is a different one, for example “at least two higher”. Then other cells are added up, but the table stays.',
      views: { tune: TUNE, table: { type: 'grid', label: 'tunes: notes down, lower notes across' } },
      *steps({ signs }) {
        const n = signs.length + 1, rows = rowsFor(signs), shown = range(0, n).map(() => Array(n).fill('')), last = signs.at(-1)
        const table = (tone = {}) => ({ rows: shown, top: range(0, n), left: range(1, n + 1), tone })
        const longer = (row) => range(0, n).map((x) => row[x] ?? '')
        if (n > 2) {
          const short = tunesOf(signs.slice(0, -1)), old = short.find((t) => lowerOf(t) > 0 && lowerOf(t) < n - 2) ?? short[0], q = lowerOf(old), end = n - 2
          const good = range(0, n).filter((x) => (x > q) === (last === 'U')), poor = range(0, n).find((x) => (x > q) !== (last === 'U'))
          yield { at: [], say: `These ${n - 1} notes follow the first ${n > 3 ? `${n - 2} signs` : 'sign'}. The last one has ${many(q, 'lower note')}. Now a new last note is to come in, and it has to go ${WAY[last]}.`, tune: notes(old, { now: [end] }), table: table() }
          for (const x of good.slice(0, 2)) {
            const tune = push(old, x), moved = old.flatMap((y, i) => (y > x ? [i] : []))
            yield { at: [], say: `It can have ${many(x, 'lower note')}. ${moved.length ? `${moved.length === 1 ? 'The blue one makes' : 'The blue ones make'} room and ${moved.length === 1 ? 'moves' : 'move'} up by one. What went up before still goes up.` : 'It stands above all others, and nobody has to move.'}`, tune: notes(tune, { pair: moved, good: [n - 1] }), table: table() }
          }
          if (poor !== undefined) yield { at: [], say: `With ${many(poor, 'lower note')} it would go ${last === 'U' ? 'down' : 'up'}. That is the other sign.`, tune: notes(push(old, poor), { bad: [n - 1] }), table: table() }
          yield { at: [], say: 'So one number is all we need of a tune: how many notes are lower than its last one. A table counts the tunes by it.', tune: notes(old, { now: [end] }), table: table() }
        }
        shown[0] = longer(rows[0])
        yield { at: 'start', say: 'One note alone, and no other one is lower: 1 tune in the column 0.', vars: {}, tune: notes([1], { now: [0] }), table: table({ good: [[0, 0]] }) }
        for (let m = 1; m < n; m++) {
          const sign = signs[m - 1], tunes = tunesOf(signs.slice(0, m))
          for (let x = 0; x <= m; x++) {
            const from = sign === 'U' ? range(0, x) : range(x, m), parts = from.map((q) => rows[m - 1][q]), tune = tunes.find((t) => lowerOf(t) === x)
            shown[m] = longer(rows[m].slice(0, x + 1))
            const had = from.length === 1 ? x - (sign === 'U') : from.length === 2 ? `${from[0]} or ${from[1]}` : `${from[0]} to ${from.at(-1)}`
            const old = sign === 'U' ? `The old last note is ${x === 1 ? 'this one' : 'one of them'}, so it had ${had} lower` : x ? `The old last note is higher, so the blue ${x === 1 ? 'one was' : 'ones were'} below it too. Before, it had ${had} lower` : from.length > 1 ? `The old last note is higher, whatever it had before: ${had} lower` : `The old last note is higher. Before, it had ${had} lower`
            const say = from.length ? `Sign ${sign}, ${m + 1} notes, ${x} lower${x ? ', blue' : ''}. ${old}. ${parts.length > 1 ? `${parts.join(' + ')} = ` : ''}${many(rows[m][x], 'tune')}.` : `Sign ${sign}, ${m + 1} notes, ${x} lower. Then the new note stands ${sign === 'U' ? 'below' : 'above'} all others, and it did not go ${WAY[sign]}. 0 tunes.`
            const drawn = tune ?? push(tunesOf(signs.slice(0, m - 1))[0], x)
            yield { at: [sign === 'U' ? 'up' : 'down', 'keep'], say, vars: { sign, lower: x }, tune: notes(drawn, tune ? { now: [m], pair: drawn.flatMap((y, i) => (y < drawn[m] ? [i] : [])) } : { bad: [m] }), table: table({ pair: from.map((q) => [m - 1, q]), good: [[m, x]] }) }
          }
        }
        yield { at: 'end', say: `The last note may stand anywhere, so add up the last row: ${rows.at(-1).join(' + ')} = ${add(rows.at(-1))}.`, vars: { sign: last }, table: table({ good: range(0, n).map((x) => [n - 1, x]) }) }
        return add(rows.at(-1))
      },
      code: {
        python: `
def count_tunes(signs):
    before = [1]                                     #@ start
    for sign in signs:
        now = []
        for lower in range(len(before) + 1):
            if sign == 'U':
                ways = sum(before[:lower])           #@ up
            else:
                ways = sum(before[lower:])           #@ down
            now.append(ways % 10_000)                #@ keep
        before = now
    return sum(before) % 10_000                      #@ end
`,
        js: `
function countTunes(signs) {
  let before = [1];                                  //@ start
  for (const sign of signs) {
    const now = [];
    for (let lower = 0; lower <= before.length; lower++) {
      let ways = 0;
      if (sign === 'U') {
        for (let old = 0; old < lower; old++) ways += before[old];   //@ up
      } else {
        for (let old = lower; old < before.length; old++) ways += before[old];   //@ down
      }
      now.push(ways % 10000);                        //@ keep
    }
    before = now;
  }
  let total = 0;
  for (const ways of before) total += ways;          //@ end
  return total % 10000;
}
`,
        java: `
class Solution {
  static int countTunes(String signs) {
    int[] before = {1};                              //@ start
    for (char sign : signs.toCharArray()) {
      int[] now = new int[before.length + 1];
      for (int lower = 0; lower < now.length; lower++) {
        int ways = 0;
        if (sign == 'U') {
          for (int old = 0; old < lower; old++) ways += before[old];   //@ up
        } else {
          for (int old = lower; old < before.length; old++) ways += before[old];   //@ down
        }
        now[lower] = ways % 10000;                   //@ keep
      }
      before = now;
    }
    int total = 0;
    for (int ways : before) total += ways;           //@ end
    return total % 10000;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countTunes(string signs) {
  vector<int> before = {1};                          //@ start
  for (char sign : signs) {
    int size = before.size();
    vector<int> now(size + 1, 0);
    for (int lower = 0; lower <= size; lower++) {
      int ways = 0;
      if (sign == 'U') {
        for (int old = 0; old < lower; old++) ways += before[old];   //@ up
      } else {
        for (int old = lower; old < size; old++) ways += before[old];   //@ down
      }
      now[lower] = ways % 10000;                     //@ keep
    }
    before = now;
  }
  int total = 0;
  for (int ways : before) total += ways;             //@ end
  return total % 10000;
}
`,
      },
    },
    {
      id: 'move-the-last-note-by-one',
      name: 'Move the last note by one place',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the number of notes. Each cell takes a single addition. For 1,000 signs these are about 500,000 additions instead of 170 million.',
      idea: [
        'Two cells side by side add up nearly the same numbers. For U the cell for `lower` adds up all old cells to its left. The cell before it had all of them but one.',
        'So for U go from left to right: a cell is the cell before it, plus one number from the old row. In the tune the last note climbs by one place. All tunes that went up still do so, and those in which it has just passed the old last note are new.',
        'For D it is the same in the mirror: go from right to left, and let the last note sink by one place at a time.',
      ],
      right: 'If the last note is above the old one, it stays above when it climbs. So no tune is lost on the way to the next cell. New are only the tunes in which the old last note is now right below the new one. For U that means the old one had `lower - 1` lower notes, so the number stands in the old row, one place to the left. For D the new note stands right below the old one instead. Before, the old one had just as many lower notes, so that is the cell straight above.',
      use: 'The one to hand in. Whenever a cell adds up all cells on one side of the old row, one running sum in the right direction is enough.',
      views: { tune: TUNE, rows: { type: 'grid', label: 'tunes: old row above, new row below' } },
      *steps({ signs }) {
        const n = signs.length + 1, all = rowsFor(signs)
        const rows = (m, upTo, tone, arrows = []) => ({ rows: [range(0, n).map((x) => all[m - 1]?.[x] ?? ''), range(0, n).map((x) => (upTo(x) ? all[m][x] ?? '' : ''))], top: range(0, n), left: [m || '', m + 1], tone, arrows })
        yield { at: 'start', say: 'One note alone, and no other one is lower: 1 tune in the column 0.', vars: {}, tune: notes([1], { now: [0] }), rows: rows(0, () => true, { good: [[1, 0]] }) }
        for (let m = 1; m < n; m++) {
          const sign = signs[m - 1], up = sign === 'U', order = up ? range(0, m + 1) : range(0, m + 1).reverse()
          // One short tune stays for the whole row, and the new note climbs or sinks at its end
          const short = tunesOf(signs.slice(0, m - 1)), base = short.find((t) => lowerOf(t) > 0 && lowerOf(t) < m - 1) ?? short.at(-1), q = lowerOf(base)
          for (const x of order) {
            const side = up ? x - 1 : x + 1, above = up ? x - 1 : x, first = x === order[0], done = up ? (c) => c <= x : (c) => c >= x
            const passed = up ? x > q : x <= q, now = up ? x === q + 1 : x === q, left = all[m][side], more = all[m - 1][above]
            const fresh = tunesOf(signs.slice(0, m - 1)).find((t) => lowerOf(t) === above), hand = up ? 'left' : 'right'
            const from = left ? `The ${left} from the ${hand} still ${left === 1 ? 'counts' : 'count'}` : `Nothing comes from the ${hand}`
            const news = now ? `${from}. New: tunes where it just passed the old last note, as here. That one had ${q} lower before, so add column ${q}`
              : passed ? `${from}, ${left === 1 ? 'it is the tune shown' : 'the tune shown is one of them'}. New: tunes where it just passed the old last note`
              : `${from}. The tune shown does not count yet, its last note is ${up ? 'below' : 'above'} the old one. ${more ? `New: ${more === 1 ? 'another one,' : `${more} others, such as`} ${push(fresh, x).join(' ')}` : 'No other one is new'}`
            const say = first
              ? `Sign ${sign}, from ${up ? 'left to right' : 'right to left'}. The new note begins at the very ${up ? 'bottom' : 'top'}, next to the old last one, blue. So it did not go ${WAY[sign]}: 0.`
              : `One place ${up ? 'up' : 'down'}. ${news}${now ? ':' : '.'} ${left} + ${more} = ${all[m][x]}.`
            yield { at: first ? [] : up ? 'up' : 'down', say, vars: { sign, lower: x }, tune: notes(push(base, x), { pair: [m - 1], [passed ? 'now' : 'bad']: [m] }), rows: rows(m, done, { ...(!first && { pair: [[1, side]], good: [[0, above]] }), now: [[1, x]] }, first ? [] : [[[1, side], [1, x]], [[0, above], [1, x]]]) }
          }
        }
        yield { at: 'end', say: `The last note may stand anywhere, so add up the new row: ${all.at(-1).join(' + ')} = ${add(all.at(-1))}.`, vars: { sign: signs.at(-1) }, rows: rows(n - 1, () => true, { good: range(0, n).map((x) => [1, x]) }) }
        return add(all.at(-1))
      },
      code: {
        python: `
def count_tunes(signs):
    before = [1]                                     #@ start
    for sign in signs:
        size = len(before)
        now = [0] * (size + 1)
        if sign == 'U':
            for lower in range(1, size + 1):
                now[lower] = (now[lower - 1] + before[lower - 1]) % 10_000   #@ up
        else:
            for lower in range(size - 1, -1, -1):
                now[lower] = (now[lower + 1] + before[lower]) % 10_000   #@ down
        before = now
    return sum(before) % 10_000                      #@ end
`,
        js: `
function countTunes(signs) {
  let before = [1];                                  //@ start
  for (const sign of signs) {
    const size = before.length, now = Array(size + 1).fill(0);
    if (sign === 'U') {
      for (let lower = 1; lower <= size; lower++) {
        now[lower] = (now[lower - 1] + before[lower - 1]) % 10000;   //@ up
      }
    } else {
      for (let lower = size - 1; lower >= 0; lower--) {
        now[lower] = (now[lower + 1] + before[lower]) % 10000;   //@ down
      }
    }
    before = now;
  }
  let total = 0;
  for (const ways of before) total += ways;          //@ end
  return total % 10000;
}
`,
        java: `
class Solution {
  static int countTunes(String signs) {
    int[] before = {1};                              //@ start
    for (char sign : signs.toCharArray()) {
      int size = before.length;
      int[] now = new int[size + 1];
      if (sign == 'U') {
        for (int lower = 1; lower <= size; lower++) {
          now[lower] = (now[lower - 1] + before[lower - 1]) % 10000;   //@ up
        }
      } else {
        for (int lower = size - 1; lower >= 0; lower--) {
          now[lower] = (now[lower + 1] + before[lower]) % 10000;   //@ down
        }
      }
      before = now;
    }
    int total = 0;
    for (int ways : before) total += ways;           //@ end
    return total % 10000;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countTunes(string signs) {
  vector<int> before = {1};                          //@ start
  for (char sign : signs) {
    int size = before.size();
    vector<int> now(size + 1, 0);
    if (sign == 'U') {
      for (int lower = 1; lower <= size; lower++) {
        now[lower] = (now[lower - 1] + before[lower - 1]) % 10000;   //@ up
      }
    } else {
      for (int lower = size - 1; lower >= 0; lower--) {
        now[lower] = (now[lower + 1] + before[lower]) % 10000;   //@ down
      }
    }
    before = now;
  }
  int total = 0;
  for (int ways : before) total += ways;             //@ end
  return total % 10000;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets a note sound twice',
      js: `
function countTunes(signs) {
  const size = signs.length + 1;
  let before = Array(size).fill(1);
  for (const sign of signs) {
    const now = Array(size).fill(0);
    let sum = 0;
    if (sign === 'U') for (let i = 0; i < size; i++) { now[i] = sum; sum = (sum + before[i]) % 10000; }
    else for (let i = size - 1; i >= 0; i--) { now[i] = sum; sum = (sum + before[i]) % 10000; }
    before = now;
  }
  return before.reduce((a, b) => a + b, 0) % 10000;
}
`,
    },
    {
      name: 'Forgets that the old note moves up when a new one comes in below',
      js: `
function countTunes(signs) {
  let before = [1];
  for (const sign of signs) {
    const size = before.length, now = Array(size + 1).fill(0);
    if (sign === 'U') for (let i = 1; i <= size; i++) now[i] = (now[i - 1] + before[i - 1]) % 10000;
    else for (let i = size - 2; i >= 0; i--) now[i] = (now[i + 1] + before[i + 1]) % 10000;
    before = now;
  }
  return before.reduce((a, b) => a + b, 0) % 10000;
}
`,
    },
    {
      name: 'Forgets which notes go to the left of the highest one',
      js: `
function countTunes(signs) {
  const size = signs.length + 1;
  const ways = Array.from({ length: size + 1 }, () => Array(size + 1).fill(1));
  for (let long = 1; long <= size; long++) {
    for (let from = 0; from + long <= size; from++) {
      const to = from + long;
      let sum = 0;
      for (let top = from; top < to; top++) {
        if (top > from && signs[top - 1] === 'D') continue;
        if (top < to - 1 && signs[top] === 'U') continue;
        sum += ways[from][top] * ways[top + 1][to];
      }
      ways[from][to] = sum % 10000;
    }
  }
  return ways[0][size];
}
`,
    },
    {
      name: 'Only counts tunes that end with the highest or the lowest note',
      js: `
function countTunes(signs) {
  let before = [1];
  for (const sign of signs) {
    const size = before.length, now = Array(size + 1).fill(0);
    if (sign === 'U') for (let i = 1; i <= size; i++) now[i] = (now[i - 1] + before[i - 1]) % 10000;
    else for (let i = size - 1; i >= 0; i--) now[i] = (now[i + 1] + before[i]) % 10000;
    before = now;
  }
  return signs[signs.length - 1] === 'U' ? before[before.length - 1] : before[0];
}
`,
    },
  ],
  mistakes: [
    { title: 'Using a note twice', text: 'A table with a column for each note seems natural. But then nobody knows which notes were used before, and 1 3 1 passes as up and down. The column has to say how many of the notes so far are lower, not which note it is.', wrong: 'Lets a note sound twice', shows: { signs: 'UD' } },
    { title: 'Being off by one when it goes down', text: 'If the new note comes in right below the old last one, it has as many lower notes as the old one had. So for D the old cell with the same number counts too. For U it does not.', wrong: 'Forgets that the old note moves up when a new one comes in below', shows: { signs: 'D' } },
    { title: 'Splitting without choosing', text: 'You can also look where the highest note stands and count both sides on their own. But then you have to choose which notes go to the left. Leaving this out gives too few.', wrong: 'Forgets which notes go to the left of the highest one', shows: { signs: 'UD' } },
    { title: 'Reading only one cell at the end', text: 'The last note may stand at any height. All cells of the last row belong to the answer, not only the one at the end of it.', wrong: 'Only counts tunes that end with the highest or the lowest note', shows: { signs: 'UDU' } },
  ],
  questions: [
    { q: 'What happens if I mix up U and D?', a: 'The number stays the same. Turn every tune upside down: the lowest note becomes the highest, and so on. Then each U becomes a D and each D a U, and no tune is lost. So this mistake never shows, and no test on this page can find it.' },
    { q: 'And if I read the signs from the back?', a: 'That gives the same number as well. Play every tune backwards: the order of the signs turns round, and each U becomes a D. After the first question that makes no difference.' },
    { q: 'Which signs have the most tunes?', a: 'Those that change every time. For four signs UDUD has 16 tunes, UDDU 11, UUDD 6 and UUUU only 1. The numbers for signs in turn are 1, 2, 5, 16, 61, 272, 1,385 and are called zigzag numbers.' },
    { q: 'How can I check my numbers?', a: 'Add up the counts for all rows of signs of one length. Every order of the notes has exactly one row of signs, so the sum has to be the number of all orders. For two signs: 1 + 2 + 2 + 1 = 6.' },
    { q: 'Why is it enough to know what is lower than the last note?', a: 'Because the notes that are still missing can be thought of as not yet fixed. A new note comes in at some height among those that are there. Whether it goes up or down depends only on the side of the old last note on which it lands.' },
    { q: 'Is there a way with the highest note?', a: 'Yes. It can only stand where the tune goes up before it and down after it. Choose which notes stand to its left, and count both sides on their own. That takes O(n³) for all parts of the signs, so the running sum is faster.' },
  ],
  related: ['orders-with-exactly-k-inversions', 'longest-selection-in-zigzag', 'order-in-waves', 'k-th-arrangement'],
}
