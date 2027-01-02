const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const ALL = 2 ** 20 - 1
const stallsIn = (a, b) => (a === b ? `stall ${a}` : `stalls ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const level = (length) => 31 - Math.clz32(length)
const kindsIn = (x) => range(0, 20).filter((k) => (x >> k) & 1)
const kinds = (x) => { const list = kindsIn(x); return list.length === 0 ? 'no kind' : list.length === 1 ? `kind ${list[0]}` : `kinds ${list.slice(0, -1).join(', ')} and ${list.at(-1)}` }

// What do all stalls of a stretch have in common? A table of stretches that double answers at once.
function commonOf(row) {
  const table = [row]
  for (let half = 1; 2 * half <= row.length; half *= 2) { const t = table.at(-1); table.push(range(0, t.length - half).map((i) => t[i] & t[i + half])) }
  return (first, last) => { const k = level(last - first + 1); return table[k][first] & table[k][last + 1 - 2 ** k] }
}
const fits = (row, notes) => { const common = commonOf(row); return notes.every(([first, last, want]) => common(first, last) === want) }
// A row in which kind 0 is missing in every second stall, kind 1 in every fourth and so on, so that long stretches share something too
const fullRow = (r, n) => r.list(n, () => ALL ^ (1 << level(Math.floor(n / r.int(1, n)))))
const notesFor = (row, stretches) => { const common = commonOf(row); return stretches.map(([a, b]) => [a, b, common(a, b)]) }
const pair = (r, n) => [r.int(0, n - 1), r.int(0, n - 1)].sort((a, b) => a - b)
const many = (n) => Math.max(2, Math.floor(n * 1.875))

const TABLE = { type: 'grid', look: 'table', label: 'who has which kind' }
const goods = (row, top) => ({ rows: range(0, top).map((k) => row.map((x) => (x >> k) & 1)), top: row.map((_, i) => String(i)), left: range(0, top).map((k) => `kind ${k}`) })

export default {
  rank: 28018,
  title: 'Numbers that obey range rules',
  known: ['rebuild an array from range AND queries'],
  also: ['restore an array from bitwise and constraints', 'find any array with given range ands', 'set bits then verify'],
  level: 'hard',
  sections: ['bits'],
  parts: { 'range-queries': 'range-updates' },
  tags: ['bit tricks', 'difference array', 'sparse table'],
  topics: ['segment-trees'],
  about: 'Old notes say what neighbouring market stalls had in common. Find a row of stalls that fits all notes, or see that there is none.',

  task: [
    'On an old market `stalls` stalls stood in a row, numbered from 0. There were 20 kinds of goods, kind 0 to kind 19. What a stall sold is written as one number: in base two its digit for kind `k`, worth 2 to the power of `k`, is 1 if the stall had that kind. So 5 means kinds 0 and 2.',
    'A few notes are left. Each one is `[first, last, common]` and says: the goods in `common` are exactly those that **every** stall from `first` to `last` had, both included. A kind that is missing in `common` was missing in at least one of these stalls.',
    'Return a row of stalls that fits all notes, one number for each stall. If several do, return any of them. If there is none, return an empty list.',
  ],
  call: {
    name: 'stallsFromNotes',
    takes: {
      stalls: { type: 'int', label: 'How many stalls', min: 1, max: 80000, least: 1, upTo: 80000, most: 8 },
      notes: { type: 'int[][]', label: 'Notes (first, last, common)', min: 0, max: ALL, least: 1, upTo: 150000, most: 5 },
    },
    gives: 'int[]',
    valid({ stalls, notes }) {
      for (const note of notes) {
        if (note.length !== 3) return 'A note has three numbers: the first stall, the last stall and what they have in common.'
        if (note[0] > note[1]) return 'The first stall of a note comes before the last one, or is the same.'
        if (note[1] >= stalls) return `The stalls go from 0 to ${stalls - 1}.`
      }
      return undefined
    },
  },
  same: (got, want, { stalls, notes }) => {
    if (want.length === 0 || got.length === 0) return got.length === want.length
    return got.length === stalls && got.every((x) => Number.isInteger(x) && x >= 0 && x <= ALL) && fits(got, notes)
  },
  examples: [
    { in: { stalls: 6, notes: [[0, 2, 5], [2, 4, 3], [4, 5, 2]] }, out: [5, 5, 7, 3, 3, 2], why: 'Stall 2 is in two notes and has the kinds of both: 5 and 3 together are 7. The stalls 4 and 5 share only kind 1, as the last note says. Other rows are right as well.' },
    { in: { stalls: 4, notes: [[0, 1, 6], [2, 3, 6], [1, 2, 2]] }, out: [], why: 'By the first two notes stalls 1 and 2 both had kind 2. But the third says that this kind was missing in one of them.' },
    { in: { stalls: 3, notes: [[1, 1, 9]] }, out: [0, 9, 0], why: 'Nothing is known about the stalls 0 and 2. They may as well have been empty.' },
  ],
  limits: [
    { is: '1 to 80,000 stalls and 1 to 150,000 notes', so: 'Writing each note into every stall it speaks of can take 12 billion steps.' },
    { is: 'Each number between 0 and 1,048,575', so: 'That is twenty digits in base two. They do not influence each other, so there are twenty small questions in one.' },
  ],
  hints: [
    'Look at one kind only. Which stalls must have it? Is there ever a reason to give it to a stall that need not have it?',
    'So give each stall only what it must have. After that one question is left for every note: does some stall of the stretch lack what the note leaves out?',
    'For one kind, a note that has it marks a stretch, and a note that lacks it asks whether something in a stretch is unmarked. Both can be done with one walk along the row for all notes together.',
  ],
  asks: {
    views: { goods: TABLE },
    *steps({ stalls, notes }) {
      const row = Array(stalls).fill(0), top = 3
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, goods: { ...goods(row, top), tone } })
      yield draw('Six stalls, and nothing is known yet. A 1 will mean that a stall has this kind.')
      const write = ([first, last, common]) => { const cells = []; for (let i = first; i <= last; i++) { row[i] |= common; for (const k of kindsIn(common)) cells.push([k, i]) } return cells }
      yield draw('The first note: stalls 0 to 2 share 5. In base two that is 101, so kinds 0 and 2.', { now: write(notes[0]) })
      yield draw('Stalls 2 to 4 share 3, the kinds 0 and 1. Stall 2 is in both notes.', { now: write(notes[1]) })
      yield draw('Stalls 4 and 5 share 2, and that is kind 1 alone.', { now: write(notes[2]) })
      yield draw('Kind 0 must be missing in stall 4 or 5. It is missing in stall 5, so the last note fits exactly.', { good: [[0, 5]], pair: [[0, 4]] })
      yield draw('The other notes fit too. Written as numbers, the row is 5 5 7 3 3 2.', {}, { answer: row.join(' ') })
    },
  },
  hidden: [
    { name: 'One stall', in: { stalls: 1, notes: [[0, 0, ALL]] }, breaks: 'A table or a tree that needs two stalls. Here one stall has all 20 kinds.' },
    { name: 'Two notes over the same stalls', in: { stalls: 3, notes: [[1, 2, 6], [0, 2, 4]] }, breaks: 'Writing a note over what stood there. Stalls 1 and 2 need the 6 and the 4, and the 6 stands in the first note.', catches: ['A later note replaces an earlier one'] },
    { name: 'The notes contradict each other', in: { stalls: 4, notes: [[1, 3, 6], [1, 3, 4]] }, breaks: 'Returning a row without looking at the notes once more. By the first note all share kind 1, by the second they do not.', catches: ['Never looks at the notes again'] },
    { name: 'Broken by a later note', in: { stalls: 2, notes: [[0, 1, 1], [0, 0, 3], [1, 1, 3]] }, breaks: 'Checking a note as soon as it is written down. The first one is right then, and two notes later it is not.', catches: ['Checks each note right after writing it'] },
    { name: 'One stall has more than the others', in: { stalls: 3, notes: [[0, 2, 1], [1, 1, 5]] }, breaks: 'Giving up because stall 1 has a kind that the long note does not name. It is enough that another stall lacks it.', catches: ['Allows no stall more than a note names'] },
    { name: 'What is missing is missing inside', in: { stalls: 3, notes: [[0, 0, 2], [2, 2, 2], [0, 2, 0]] }, breaks: 'Comparing only the first and the last stall of a note. Both have kind 1, but the one between them does not.', catches: ['Looks only at both ends'] },
    { name: 'A note that ends at the last stall', in: { stalls: 4, notes: [[0, 3, 7], [2, 3, 7]] }, breaks: 'Stopping before the last stall of a note. Stall 3 has to have all three kinds.', catches: ['Leaves out the last stall of a note'] },
    { name: 'Two notes that add up', in: { stalls: 4, notes: [[0, 3, 2], [0, 1, 6], [2, 3, 6]] }, breaks: 'Being sure of the first note too early. Each half gets kind 2 later, so in the end all four stalls share it.', catches: ['Checks each note right after writing it'] },
    { name: 'Nothing in common', in: { stalls: 2, notes: [[0, 1, 0]] }, breaks: 'Starting with full stalls and taking goods away only where a note names some.' },
    { name: 'The last of the twenty kinds', in: { stalls: 5, notes: [[1, 4, 1], [0, 4, 524289]] }, breaks: 'Looking at 19 kinds only. The second note wants kind 19 in all stalls, and the first one denies it for four of them.', catches: ['Checks each note right after writing it'] },
    { name: 'Three thousand stalls, by chance', size: 3000, make: 'random', breaks: 'Any slip at the ends of a stretch. 5,625 notes of every length.', catches: ['Looks only at both ends', 'Leaves out the last stall of a note'] },
    { name: 'Largest size, short notes', size: 80000, make: (r, n) => ({ stalls: n, notes: notesFor(r.list(n, () => r.int(0, ALL) | r.int(0, ALL)), r.list(many(n), () => { const a = r.int(0, n - 1); return [a, Math.min(n - 1, a + r.int(0, 9))] })) }), breaks: 'Leaving a gap between two neighbouring notes. Nearly every stall is in several short ones.', catches: ['A later note replaces an earlier one'] },
    { name: 'Largest size, notes of every length', size: 80000, make: 'random', breaks: 'Writing each note into every stall of its stretch. That is 27,000 stalls on average, for 150,000 notes.', catches: ['stall-by-stall: python, js, cpp'], near: ['stall-by-stall: java'] },
    { name: 'Largest size, nearly the whole row', size: 80000, make: (r, n) => ({ stalls: n, notes: notesFor(fullRow(r, n), r.list(many(n), () => [r.int(0, n >> 3), r.int(n - 1 - (n >> 3), n - 1)])) }), breaks: 'Walking along 70,000 stalls for every note, once to write and once to check.', catches: ['stall-by-stall'] },
    { name: 'Largest size, the last note is wrong', size: 80000, make: (r, n) => { const notes = notesFor(fullRow(r, n).map((x) => x | 524288), r.list(many(n) - 1, () => pair(r, n))), [a, b, common] = notes[0]; return { stalls: n, notes: [...notes, [a, b, common ^ 524288]] } }, want: () => [], breaks: 'Trusting the notes after checking many of them. Only the last of 150,000 cannot be true.', catches: ['stall-by-stall: python, js, cpp', 'Never looks at the notes again'], near: ['stall-by-stall: java'] },
  ],
  random: (r, n = 0) => {
    if (n) return { stalls: n, notes: notesFor(fullRow(r, n), r.list(many(n), () => pair(r, n))) }
    const stalls = r.int(1, 7), notes = notesFor(r.list(stalls, () => r.int(0, 7) | r.int(0, 7)), r.list(r.int(1, 5), () => pair(r, stalls)))
    if (r.int(0, 2) === 0) r.pick(notes)[2] ^= 1 << r.int(0, 2)
    return { stalls, notes }
  },
  worst: (n) => ({ stalls: n, notes: range(0, many(n)).map((i) => [i % (n >> 3 || 1), n - 1 - ((i * 3) % (n >> 3 || 1)), ALL]) }),

  approaches: [
    {
      id: 'stall-by-stall',
      name: 'Write every note into its stalls',
      time: 'O(n · m)', space: 'O(n)',
      growth: false,
      cost: 'For m notes. Each one is written into all its stalls and read from them again, and that can be all n.',
      idea: 'Start with empty stalls. For each note give its goods to every stall it speaks of, on top of what is there already. When all notes are written down, go through them once more and work out what the stalls of each one really have in common.',
      right: 'A stall gets only what it must have. If a kind is shared although a note denies it, then every stall of that note must have it because of other notes, and no row can fit. If all notes agree, this row is an answer.',
      use: 'For short notes or a few thousand stalls. The quicker ways do the same two rounds, only without touching each stall for each note.',
      views: { goods: TABLE },
      *steps({ stalls, notes }) {
        const row = Array(stalls).fill(0), top = Math.max(1, ...notes.map(([, , x]) => kindsIn(x).length && kindsIn(x).at(-1) + 1))
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, goods: { ...goods(row, top), tone } })
        yield draw('empty', `${stalls === 1 ? 'One empty stall' : `${stalls} empty stalls`}. They get only what a note demands.`)
        for (const [first, last, common] of notes) {
          const cells = []
          for (let i = first; i <= last; i++) { row[i] |= common; for (const k of kindsIn(common)) cells.push([k, i]) }
          yield draw('write', `${big(stallsIn(first, last))}: ${common} is ${kinds(common)}. ${first === last ? 'It has to have' : 'Each has to have'} ${common ? `${kindsIn(common).length === 1 ? 'it' : 'them'}, whatever else is there` : 'nothing for this note'}.`, { now: cells })
        }
        for (const [first, last, want] of notes) {
          const common = row.slice(first, last + 1).reduce((a, b) => a & b), extra = common & ~want
          const cells = range(first, last + 1).flatMap((i) => kindsIn(extra || want).map((k) => [k, i]))
          yield draw(extra ? ['both', 'refuse'] : 'both', extra ? `${big(stallsIn(first, last))} must all have ${kinds(extra)}, but the note says that it is not shared. No row fits.` : `${big(stallsIn(first, last))} have ${common} in common, and the note says ${want}.`, { [extra ? 'bad' : 'good']: cells }, { common })
          if (extra) return []
        }
        yield draw('answer', `All notes fit. The row is ${row.join(' ')}.`)
        return row
      },
      code: {
        python: `
def stalls_from_notes(stalls, notes):
    row = [0] * stalls                            #@ empty
    for first, last, common in notes:
        for i in range(first, last + 1):          #@ write
            row[i] |= common                      #@ write
    for first, last, common in notes:
        both = row[first]                         #@ both
        for i in range(first, last + 1):          #@ both
            both &= row[i]                        #@ both
        if both != common:                        #@ both
            return []                             #@ refuse
    return row                                    #@ answer
`,
        js: `
function stallsFromNotes(stalls, notes) {
  const row = new Array(stalls).fill(0);          //@ empty
  for (const [first, last, common] of notes) {
    for (let i = first; i <= last; i++) row[i] |= common;  //@ write
  }
  for (const [first, last, common] of notes) {
    let both = row[first];                        //@ both
    for (let i = first; i <= last; i++) both &= row[i];    //@ both
    if (both !== common) return [];               //@ both refuse
  }
  return row;                                     //@ answer
}
`,
        java: `
class Solution {
  static int[] stallsFromNotes(int stalls, int[][] notes) {
    int[] row = new int[stalls];                  //@ empty
    for (int[] note : notes) {
      for (int i = note[0]; i <= note[1]; i++) row[i] |= note[2];  //@ write
    }
    for (int[] note : notes) {
      int both = row[note[0]];                    //@ both
      for (int i = note[0]; i <= note[1]; i++) both &= row[i];     //@ both
      if (both != note[2]) return new int[0];     //@ both refuse
    }
    return row;                                   //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> stallsFromNotes(int stalls, const vector<vector<int>>& notes) {
  vector<int> row(stalls);                        //@ empty
  for (const vector<int>& note : notes) {
    for (int i = note[0]; i <= note[1]; i++) row[i] |= note[2];  //@ write
  }
  for (const vector<int>& note : notes) {
    int both = row[note[0]];                      //@ both
    for (int i = note[0]; i <= note[1]; i++) both &= row[i];     //@ both
    if (both != note[2]) return {};               //@ both refuse
  }
  return row;                                     //@ answer
}
`,
      },
    },
    {
      id: 'kind-by-kind',
      name: 'One kind of goods at a time',
      time: 'O((n + m) · k)', space: 'O(n)',
      growth: false,
      cost: 'For m notes and k = 20 kinds. Each kind takes one walk along the stalls and two through the notes.',
      idea: [
        'Take a single kind. Notes that name it want it in a whole stretch. Write only the two ends of each stretch: one more begins at `first`, one less behind `last`. On a walk from left to right the sum of these changes tells how many stretches are open, and a stall needs the kind if at least one is.',
        'On the same walk count the stalls that lack the kind. For a note that does not name it, compare the count before its first stall with the count behind its last one. If they are equal, nobody lacks the kind there, and no row fits.',
      ],
      right: 'The digits of a number do not touch each other when numbers are compared for what they share. So a row fits if and only if it fits for each kind alone. For one kind the marked stalls are those that must have it, and the count finds out whether a denied stretch is marked from end to end.',
      use: 'When numbers are only linked by and, or: take the digits apart, and ranges become plus 1 and minus 1.',
      views: { goods: TABLE, walk: { ...TABLE, label: 'the walk for one kind' } },
      *steps({ stalls, notes }) {
        const row = Array(stalls).fill(0), top = Math.max(1, ...notes.map(([, , x]) => kindsIn(x).length && kindsIn(x).at(-1) + 1))
        const blank = { change: Array(stalls + 1).fill(''), open: Array(stalls + 1).fill(''), missing: Array(stalls + 1).fill('') }
        const draw = (at, say, { change, open, missing } = blank, tone = {}, tones = {}, vars = {}) => ({ at, say, vars, goods: { ...goods(row, top), tone: tones }, walk: { rows: [change, open, missing], top: range(0, stalls + 1).map(String), left: ['change', 'open', 'missing'], tone } })
        yield draw('empty', `Start with ${stalls === 1 ? 'an empty stall' : 'empty stalls'}. ${top === 1 ? 'Kind 0 comes first.' : `Kinds 0 to ${top - 1} occur in the notes.`}`)
        for (let kind = 0; kind < top; kind++) {
          const bit = 1 << kind, change = Array(stalls + 1).fill(0), open = Array(stalls + 1).fill(''), missing = Array(stalls + 1).fill(0), named = notes.filter(([, , x]) => x & bit), denied = notes.filter(([, , x]) => !(x & bit))
          for (const [first, last] of named) { change[first]++; change[last + 1]-- }
          yield draw(named.length ? ['kind', 'ends'] : 'kind', named.length ? `Kind ${kind} is wanted for ${named.map(([a, b]) => stallsIn(a, b)).join(', ')}. Write +1 where ${named.length === 1 ? 'the stretch begins and -1 behind it' : 'a stretch begins and -1 behind its end'}.` : `No note names kind ${kind}.`, { ...blank, change }, { now: named.flatMap(([a, b]) => [[0, a], [0, b + 1]]) }, {}, { kind })
          let sum = 0
          for (let i = 0; i < stalls; i++) { sum += change[i]; open[i] = sum; if (sum) row[i] |= bit; missing[i + 1] = missing[i] + (sum ? 0 : 1) }
          const have = range(0, stalls).filter((i) => open[i])
          yield draw(['walk', ...(have.length ? ['give'] : []), ...(have.length < stalls ? ['lack'] : [])], `Add up the changes. ${have.length === 0 ? 'Nothing is open anywhere, so nobody gets it.' : `Where a stretch is open, the stall gets kind ${kind}.`} Below stands how many lacked it before.`, { change, open, missing }, { pair: have.map((i) => [1, i]) }, { now: have.map((i) => [kind, i]) }, { kind })
          for (const [first, last, common] of denied) {
            const lack = missing[last + 1] - missing[first]
            yield draw(lack ? 'compare' : ['compare', 'refuse'], `${big(stallsIn(first, last))} ${first === last ? 'does' : 'do'} not share kind ${kind}, says the ${common}. Missing there: ${missing[last + 1]} − ${missing[first]} = ${lack}. ${lack ? 'That fits.' : 'So no row fits.'}`, { change, open, missing }, { [lack ? 'good' : 'bad']: [[2, first], [2, last + 1]] }, {}, { kind })
            if (!lack) return []
          }
        }
        yield draw('answer', `The other kinds are named in no note, and nobody gets them. The row is ${row.join(' ')}.`)
        return row
      },
      code: {
        python: `
def stalls_from_notes(stalls, notes):
    row = [0] * stalls                                       #@ empty
    for kind in range(20):                                   #@ kind
        bit = 1 << kind                                      #@ kind
        change, missing = [0] * (stalls + 1), [0] * (stalls + 1)  #@ kind
        for first, last, common in notes:
            if common & bit:
                change[first] += 1                           #@ ends
                change[last + 1] -= 1                        #@ ends
        open_now = 0                                         #@ walk
        for i in range(stalls):                              #@ walk
            open_now += change[i]                            #@ walk
            if open_now:
                row[i] |= bit                                #@ give
                missing[i + 1] = missing[i]                  #@ give
            else:
                missing[i + 1] = missing[i] + 1              #@ lack
        for first, last, common in notes:
            if not common & bit and missing[first] == missing[last + 1]:  #@ compare
                return []                                    #@ refuse
    return row                                               #@ answer
`,
        js: `
function stallsFromNotes(stalls, notes) {
  const row = new Array(stalls).fill(0);                     //@ empty
  for (let kind = 0; kind < 20; kind++) {                    //@ kind
    const bit = 1 << kind;                                   //@ kind
    const change = new Int32Array(stalls + 1), missing = new Int32Array(stalls + 1);  //@ kind
    for (const [first, last, common] of notes) {
      if (common & bit) {
        change[first]++;                                     //@ ends
        change[last + 1]--;                                  //@ ends
      }
    }
    let open = 0;                                            //@ walk
    for (let i = 0; i < stalls; i++) {                       //@ walk
      open += change[i];                                     //@ walk
      if (open > 0) row[i] |= bit;                           //@ give
      missing[i + 1] = missing[i] + (open > 0 ? 0 : 1);      //@ give lack
    }
    for (const [first, last, common] of notes) {
      if (!(common & bit) && missing[first] === missing[last + 1]) {  //@ compare
        return [];                                           //@ refuse
      }
    }
  }
  return row;                                                //@ answer
}
`,
        java: `
class Solution {
  static int[] stallsFromNotes(int stalls, int[][] notes) {
    int[] row = new int[stalls];                             //@ empty
    for (int kind = 0; kind < 20; kind++) {                  //@ kind
      int bit = 1 << kind, open = 0;                         //@ kind
      int[] change = new int[stalls + 1], missing = new int[stalls + 1];  //@ kind
      for (int[] note : notes) {
        if ((note[2] & bit) != 0) {
          change[note[0]]++;                                 //@ ends
          change[note[1] + 1]--;                             //@ ends
        }
      }
      for (int i = 0; i < stalls; i++) {                     //@ walk
        open += change[i];                                   //@ walk
        if (open > 0) row[i] |= bit;                         //@ give
        missing[i + 1] = missing[i] + (open > 0 ? 0 : 1);    //@ give lack
      }
      for (int[] note : notes) {
        if ((note[2] & bit) == 0 && missing[note[0]] == missing[note[1] + 1]) {  //@ compare
          return new int[0];                                 //@ refuse
        }
      }
    }
    return row;                                              //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> stallsFromNotes(int stalls, const vector<vector<int>>& notes) {
  vector<int> row(stalls);                                   //@ empty
  for (int kind = 0; kind < 20; kind++) {                    //@ kind
    int bit = 1 << kind, open = 0;                           //@ kind
    vector<int> change(stalls + 1), missing(stalls + 1);     //@ kind
    for (const vector<int>& note : notes) {
      if (note[2] & bit) {
        change[note[0]]++;                                   //@ ends
        change[note[1] + 1]--;                               //@ ends
      }
    }
    for (int i = 0; i < stalls; i++) {                       //@ walk
      open += change[i];                                     //@ walk
      if (open > 0) row[i] |= bit;                           //@ give
      missing[i + 1] = missing[i] + (open > 0 ? 0 : 1);      //@ give lack
    }
    for (const vector<int>& note : notes) {
      if (!(note[2] & bit) && missing[note[0]] == missing[note[1] + 1]) {  //@ compare
        return {};                                           //@ refuse
      }
    }
  }
  return row;                                                //@ answer
}
`,
      },
    },
    {
      id: 'stretches-that-double',
      name: 'Two stretches for each note',
      time: 'O(n log n + m)', space: 'O(n log n)',
      growth: false,
      cost: 'For m notes. There are 17 rows of stretches for 80,000 stalls, one for each length 1, 2, 4 and so on. They are filled from the longest down and then from the shortest up, and a note reads or writes two cells.',
      idea: [
        'Every stretch is covered by two stretches whose length is a power of two, the largest that fits: one begins at `first`, the other ends at `last`. That they overlap does no harm, for having a kind twice is the same as having it once.',
        'Write each note into these two cells of a table. When all are written, go from the longest stretches down: what a stretch must have, both its halves must have. In the row of length 1 stand the stalls.',
        'Then the other way round. What a stretch shares is what both its halves share, so the table can be filled from length 1 up. Two cells tell for each note what its stalls share.',
      ],
      right: 'Each stall of a note lies in one of its two stretches, and no stall outside does. So handing down gives every stall exactly the goods of its notes. Reading works for the same reason: what the two stretches share is what all stalls of the note share.',
      use: 'When all ranges are known before the first answer is needed, and overlapping does no harm: and, or, smallest, largest.',
      views: { must: { ...TABLE, label: 'what a stretch must have, by where it begins' }, share: { ...TABLE, label: 'what a stretch shares' } },
      *steps({ stalls, notes }) {
        const levels = level(stalls) + 1, width = (k) => stalls - 2 ** k + 1
        const must = range(0, levels).map((k) => Array(width(k)).fill(0)), share = range(0, levels).map(() => [])
        const table = (t) => ({ rows: t.map((row) => range(0, stalls).map((i) => row[i] ?? '')), top: range(0, stalls).map(String), left: range(0, levels).map((k) => `length ${2 ** k}`) })
        const draw = (at, say, tone = {}, tones = {}) => ({ at, say, vars: {}, must: { ...table(must), tone }, share: { ...table(share), tone: tones } })
        yield draw('table', `One row for each length up to ${2 ** (levels - 1)}. Nothing is demanded yet.`)
        for (const [first, last, common] of notes) {
          const k = level(last - first + 1), second = last + 1 - 2 ** k
          must[k][first] |= common
          must[k][second] |= common
          yield draw('note', `${big(stallsIn(first, last))} must have ${common}. ${second === first ? `That is one stretch of length ${2 ** k}.` : `Two stretches of length ${2 ** k} cover them, from ${first} and from ${second}.`}`, { now: [[k, first], ...(second === first ? [] : [[k, second]])] })
        }
        for (let k = levels - 1; k > 0; k--) {
          const from = range(0, width(k)).filter((i) => must[k][i])
          for (const i of from) { must[k - 1][i] |= must[k][i]; must[k - 1][i + 2 ** (k - 1)] |= must[k][i] }
          yield draw(from.length ? ['rows', 'hand'] : 'rows', from.length ? `Length ${2 ** k} hands down: ${from.length === 1 ? `the ${must[k][from[0]]} goes` : 'each number goes'} to both halves, on top of what stands there.` : `Nothing stands in the row of length ${2 ** k}.`, { pair: from.map((i) => [k, i]), now: [...new Set(from.flatMap((i) => [i, i + 2 ** (k - 1)]))].map((i) => [k - 1, i]) })
        }
        share[0] = [...must[0]]
        for (let k = 1; k < levels; k++) share[k] = range(0, width(k)).map((i) => share[k - 1][i] & share[k - 1][i + 2 ** (k - 1)])
        yield draw(levels > 1 ? ['shared', 'up'] : 'shared', levels > 1 ? 'The stalls stand in the first row. Now fill the second table upwards: a stretch shares what both its halves share.' : 'The only stall stands in the first row, and it shares everything with itself.', { good: must[0].map((_, i) => [0, i]) })
        for (const [first, last, common] of notes) {
          const k = level(last - first + 1), second = last + 1 - 2 ** k, both = share[k][first] & share[k][second], ok = both === common
          yield draw(ok ? 'check' : ['check', 'refuse'], `${big(stallsIn(first, last))} ${first === last ? 'has' : 'share'} ${second === first ? both : `what ${share[k][first]} and ${share[k][second]} share, which is ${both}`}. The note says ${common}${ok ? ', so it fits' : ', and no row fits'}.`, {}, { [ok ? 'good' : 'bad']: [[k, first], ...(second === first ? [] : [[k, second]])] })
          if (!ok) return []
        }
        yield draw('answer', `Every note fits, and the row is ${must[0].join(' ')}.`)
        return must[0]
      },
      code: {
        python: `
def stalls_from_notes(stalls, notes):
    levels = stalls.bit_length()
    must = [[0] * stalls for _ in range(levels)]                 #@ table
    for first, last, common in notes:
        k = (last - first + 1).bit_length() - 1                  #@ note
        must[k][first] |= common                                 #@ note
        must[k][last + 1 - (1 << k)] |= common                   #@ note
    for k in range(levels - 1, 0, -1):                           #@ rows
        below, half = must[k - 1], 1 << (k - 1)                  #@ rows
        for i, goods in enumerate(must[k]):                      #@ rows
            if goods:
                below[i] |= goods                                #@ hand
                below[i + half] |= goods                         #@ hand
    share = [must[0]]                                            #@ shared
    for k in range(1, levels):
        below = share[-1]                                        #@ up
        share.append([a & b for a, b in zip(below, below[1 << (k - 1):])])  #@ up
    for first, last, common in notes:
        k = (last - first + 1).bit_length() - 1                  #@ check
        if share[k][first] & share[k][last + 1 - (1 << k)] != common:  #@ check
            return []                                            #@ refuse
    return must[0]                                               #@ answer
`,
        js: `
function stallsFromNotes(stalls, notes) {
  const level = (length) => 31 - Math.clz32(length), levels = level(stalls) + 1;
  const must = Array.from({ length: levels }, () => new Array(stalls).fill(0));  //@ table
  for (const [first, last, common] of notes) {
    const k = level(last - first + 1);                           //@ note
    must[k][first] |= common;                                    //@ note
    must[k][last + 1 - (1 << k)] |= common;                      //@ note
  }
  for (let k = levels - 1; k > 0; k--) {                         //@ rows
    const half = 1 << (k - 1);                                   //@ rows
    for (let i = 0; i + 2 * half <= stalls; i++) {               //@ rows
      must[k - 1][i] |= must[k][i];                              //@ hand
      must[k - 1][i + half] |= must[k][i];                       //@ hand
    }
  }
  const share = [must[0]];                                       //@ shared
  for (let k = 1; k < levels; k++) {
    const below = share[k - 1], half = 1 << (k - 1), row = new Array(stalls).fill(0);  //@ up
    for (let i = 0; i + 2 * half <= stalls; i++) row[i] = below[i] & below[i + half];  //@ up
    share.push(row);                                             //@ up
  }
  for (const [first, last, common] of notes) {
    const k = level(last - first + 1);                           //@ check
    const both = share[k][first] & share[k][last + 1 - (1 << k)];  //@ check
    if (both !== common) return [];                              //@ check refuse
  }
  return must[0];                                                //@ answer
}
`,
        java: `
class Solution {
  static int level(int length) {
    return 31 - Integer.numberOfLeadingZeros(length);
  }

  static int[] stallsFromNotes(int stalls, int[][] notes) {
    int levels = level(stalls) + 1;
    int[][] must = new int[levels][stalls];                      //@ table
    for (int[] note : notes) {
      int k = level(note[1] - note[0] + 1);                      //@ note
      must[k][note[0]] |= note[2];                               //@ note
      must[k][note[1] + 1 - (1 << k)] |= note[2];                //@ note
    }
    for (int k = levels - 1; k > 0; k--) {                       //@ rows
      int half = 1 << (k - 1);                                   //@ rows
      for (int i = 0; i + 2 * half <= stalls; i++) {             //@ rows
        must[k - 1][i] |= must[k][i];                            //@ hand
        must[k - 1][i + half] |= must[k][i];                     //@ hand
      }
    }
    int[][] share = new int[levels][stalls];                     //@ shared
    share[0] = must[0];                                          //@ shared
    for (int k = 1; k < levels; k++) {
      int half = 1 << (k - 1);                                   //@ up
      for (int i = 0; i + 2 * half <= stalls; i++) {             //@ up
        share[k][i] = share[k - 1][i] & share[k - 1][i + half];  //@ up
      }
    }
    for (int[] note : notes) {
      int k = level(note[1] - note[0] + 1);                      //@ check
      int both = share[k][note[0]] & share[k][note[1] + 1 - (1 << k)];  //@ check
      if (both != note[2]) return new int[0];                    //@ check refuse
    }
    return must[0];                                              //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

static int level(int length) {
  int k = 0;
  while (2 << k <= length) k++;
  return k;
}

vector<int> stallsFromNotes(int stalls, const vector<vector<int>>& notes) {
  int levels = level(stalls) + 1;
  vector<vector<int>> must(levels, vector<int>(stalls));         //@ table
  for (const vector<int>& note : notes) {
    int k = level(note[1] - note[0] + 1);                        //@ note
    must[k][note[0]] |= note[2];                                 //@ note
    must[k][note[1] + 1 - (1 << k)] |= note[2];                  //@ note
  }
  for (int k = levels - 1; k > 0; k--) {                         //@ rows
    int half = 1 << (k - 1);                                     //@ rows
    for (int i = 0; i + 2 * half <= stalls; i++) {               //@ rows
      must[k - 1][i] |= must[k][i];                              //@ hand
      must[k - 1][i + half] |= must[k][i];                       //@ hand
    }
  }
  vector<vector<int>> share(levels, vector<int>(stalls));        //@ shared
  share[0] = must[0];                                            //@ shared
  for (int k = 1; k < levels; k++) {
    int half = 1 << (k - 1);                                     //@ up
    for (int i = 0; i + 2 * half <= stalls; i++) {               //@ up
      share[k][i] = share[k - 1][i] & share[k - 1][i + half];    //@ up
    }
  }
  for (const vector<int>& note : notes) {
    int k = level(note[1] - note[0] + 1);                        //@ check
    int both = share[k][note[0]] & share[k][note[1] + 1 - (1 << k)];  //@ check
    if (both != note[2]) return {};                              //@ check refuse
  }
  return must[0];                                                //@ answer
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'A later note replaces an earlier one',
      js: `
function stallsFromNotes(stalls, notes) {
  const row = Array(stalls).fill(0);
  for (const [first, last, common] of notes) row.fill(common, first, last + 1);
  for (const [first, last, common] of notes) if (row.slice(first, last + 1).reduce((a, b) => a & b) !== common) return [];
  return row;
}
`,
    },
    {
      name: 'Never looks at the notes again',
      js: `
function stallsFromNotes(stalls, notes) {
  const change = Array.from({ length: 20 }, () => Array(stalls + 1).fill(0));
  for (const [first, last, common] of notes) {
    for (let k = 0; k < 20; k++) if ((common >> k) & 1) { change[k][first]++; change[k][last + 1]--; }
  }
  const open = Array(20).fill(0);
  return Array.from({ length: stalls }, (_, i) => {
    let goods = 0;
    for (let k = 0; k < 20; k++) { open[k] += change[k][i]; if (open[k] > 0) goods |= 1 << k; }
    return goods;
  });
}
`,
    },
    {
      name: 'Checks each note right after writing it',
      js: `
function stallsFromNotes(stalls, notes) {
  const row = Array(stalls).fill(0);
  for (const [first, last, common] of notes) {
    let both = (1 << 20) - 1;
    for (let i = first; i <= last; i++) { row[i] |= common; both &= row[i]; }
    if (both !== common) return [];
  }
  return row;
}
`,
    },
    {
      name: 'Allows no stall more than a note names',
      js: `
function stallsFromNotes(stalls, notes) {
  const row = Array(stalls).fill(0);
  for (const [first, last, common] of notes) for (let i = first; i <= last; i++) row[i] |= common;
  for (const [first, last, common] of notes) for (let i = first; i <= last; i++) if (row[i] !== common) return [];
  return row;
}
`,
    },
    {
      name: 'Looks only at both ends',
      js: `
function stallsFromNotes(stalls, notes) {
  const row = Array(stalls).fill(0);
  for (const [first, last, common] of notes) for (let i = first; i <= last; i++) row[i] |= common;
  for (const [first, last, common] of notes) if ((row[first] & row[last]) !== common) return [];
  return row;
}
`,
    },
    {
      name: 'Leaves out the last stall of a note',
      js: `
function stallsFromNotes(stalls, notes) {
  const row = Array(stalls).fill(0);
  for (const [first, last, common] of notes) { row[first] |= common; for (let i = first; i < last; i++) row[i] |= common; }
  for (const [first, last, common] of notes) {
    let both = row[first];
    for (let i = first; i < last; i++) both &= row[i];
    if (both !== common) return [];
  }
  return row;
}
`,
    },
  ],
  mistakes: [
    { title: 'Checking too early', text: 'A note can be true when it is written down and become false later, because another note adds goods to its stalls. Write all notes first, then check all of them.', wrong: 'Checks each note right after writing it', shows: { stalls: 3, notes: [[0, 2, 4], [0, 1, 6], [2, 2, 6]] } },
    { title: 'Reading a note as at most', text: 'A single stall may have more than the note names. Only what all stalls of the stretch have counts as shared.', wrong: 'Allows no stall more than a note names', shows: { stalls: 2, notes: [[0, 0, 3], [0, 1, 2]] } },
    { title: 'Giving away more than necessary', text: 'Extra goods can never help: they make no note true that is false without them, but they can make two stalls share something that a note denies.' },
    { title: 'Writing over the older note', text: 'A stall in two notes needs the goods of both. Join them with or, do not replace the number.', wrong: 'A later note replaces an earlier one', shows: { stalls: 3, notes: [[0, 1, 1], [1, 2, 2]] } },
    { title: 'Checking the ends of a stretch only', text: 'The stall that lacks a kind can stand anywhere between them.', wrong: 'Looks only at both ends', shows: { stalls: 4, notes: [[0, 0, 1], [3, 3, 1], [0, 3, 0]] } },
  ],
  questions: [
    { q: 'Could there be a row although this one fails?', a: 'No. Every right row gives each stall at least what this one does. If all stalls of a note have a denied kind here, they have it in every other row too.' },
    { q: 'Does a segment tree work as well?', a: 'Yes. Write each note into the parts that make up its stretch and hand everything down at the end. Then fill the parts again from below and ask for each note. That is O(n + m log n), with a little more code.' },
    { q: 'What if the notes come one by one and the answer is wanted after each?', a: 'Whether a row exists can only change from yes to no. So halve over the number of notes: find the first one after which no row fits. That costs 18 rounds of the whole work.' },
    { q: 'And if a note gives what the stalls have together, not what they share?', a: 'Turn all digits round. What nobody in the stretch has is then what all lack, and the same solution works on the turned numbers.' },
  ],
  related: ['and-of-a-whole-range', 'add-to-many-ranges', 'smallest-values-of-ranges-that-double', 'fill-a-range-with-one-value'],
}
