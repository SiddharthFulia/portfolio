const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const head = (n) => ({ top: upTo(n), left: upTo(n) })
const rowsOf = (knows) => knows.map((line, a) => [...line].map((x, b) => (a === b ? '-' : x)))
const questions = (k) => (k === 1 ? '1 question' : `${k} questions`)

export default {
  rank: 441,
  title: 'Everybody knows them, they know nobody',
  known: ['celebrity problem', 'universal sink'],
  also: ['find the celebrity', 'town judge'],
  level: 'easy',
  sections: ['advanced-graphs'],
  tags: ['graph', 'matrix', 'greedy'],
  topics: ['graphs'],
  about: 'The new captain came on board today. All sailors know him from a picture, he knows none of them. Find him with few questions.',

  task: [
    'There are `n` persons on a ship, numbered from 0 to `n - 1`. One of them may be the new captain. He came on board today, so he knows nobody. But all others know him, because his picture has been hanging in the mess for weeks.',
    '`knows` is a table: in row `a`, at place `b`, there is a `1` if person `a` knows person `b`, and a `0` if not. Knowing goes one way only. What the table says about a person and themselves does not count, there is always a `0`.',
    'Return the number of the person whom all others know and who knows none of them, or -1 if there is nobody like that. A person who is alone on board is the captain. Try to look at as few entries of the table as you can.',
  ],
  call: {
    name: 'findCaptain',
    takes: { knows: { type: 'string[]', label: 'Who knows whom, row by row', least: 1, upTo: 500, most: 7 } },
    gives: 'int',
    valid({ knows }) {
      const n = knows.length
      if (knows.some((line) => !/^[01]*$/.test(line))) return 'The rows of the table have only 0 and 1, such as 0110.'
      if (knows.some((line) => line.length !== n)) return `With ${n} rows, each row needs ${n} signs: one for each person.`
      if (knows.some((line, a) => line[a] === '1')) return 'Nobody is asked about themselves: row 0 begins with a 0, row 1 has a 0 at place 1, and so on.'
    },
  },
  examples: [
    { in: { knows: ['001010', '101010', '100010', '011010', '000000', '001010'] }, out: 4, why: 'Row 4 has no 1, so 4 knows nobody. And all the others have a 1 at place 4.' },
    { in: { knows: ['0100', '0000', '0100', '0010'] }, out: -1, why: 'Person 1 knows nobody. But 3 does not know person 1, so he is a stranger and not the captain.' },
    { in: { knows: ['010', '001', '010'] }, out: -1, why: 'Person 1 is known to both others, but knows person 2. So he has been here before today.' },
  ],
  limits: [
    { is: '1 to 500 persons', so: 'The table has up to 250,000 entries. Less than 1,500 of them are enough for the answer.' },
    { is: 'There can be nobody who fits', met: ({ knows }) => knows.length > 1 && knows.every((line) => line.includes('1')) },
  ],
  hints: [
    'What do the row and the column of the captain look like in the table? Can there be two captains?',
    'You ask: does person 3 know person 5? Suppose the answer is yes. What do you know about 3 now? And if it is no, what do you know about 5?',
    'With one question somebody drops out, whatever the answer is. How many questions until only one person is left, and is this person the captain for certain?',
  ],
  asks: {
    views: { table: { type: 'grid', label: 'row: whom do they know. Column: who knows them', look: 'table' } },
    *steps({ knows }) {
      const n = knows.length, rows = rowsOf(knows), row = (a) => upTo(n).map((b) => [a, b]), col = (b) => upTo(n).filter((a) => a !== b).map((a) => [a, b])
      const draw = (say, tone = {}) => ({ say, table: { rows, ...head(n), tone } })
      yield draw('Six persons on a ship. Row 0 has a 1 below 2 and 4: person 0 knows these two and nobody else.', { pair: row(0), now: [[0, 2], [0, 4]] })
      yield draw('Knowing goes one way. 5 knows 2, but 2 does not know 5.', { now: [[5, 2]], bad: [[2, 5]] })
      yield draw('You are looking for the captain. He knows nobody, so his row has no 1.', { good: row(4) })
      yield draw('And all others know him, so his column is full of ones.', { good: [...row(4), ...col(4)] })
      yield draw('Person 2 is well known too, only 4 does not know him. But 2 knows 0 and 4, so he is not the captain.', { bad: [[2, 0], [2, 4], [4, 2]], pair: col(2).filter(([a]) => a !== 4) })
      yield draw('Person 4 fits in both ways, so return 4. If nobody fits, return -1.', { good: [...row(4), ...col(4)] })
    },
  },
  cases: [
    { name: 'One person', in: { knows: ['0'] } },
    { name: 'Two persons, the second is the captain', in: { knows: ['01', '00'] } },
    { name: 'Two strangers', in: { knows: ['00', '00'] } },
    { name: 'Two old friends', in: { knows: ['01', '10'] } },
    { name: 'The captain is the last one', in: { knows: ['01001', '00101', '00011', '10001', '00000'] } },
    { name: 'The captain is the first one', in: { knows: ['00000', '10100', '11010', '10001', '10000'] } },
    { name: 'All know each other', in: { knows: ['0111', '1011', '1101', '1110'] } },
    { name: 'A single one does not know him', in: { knows: ['00010', '00010', '00010', '00000', '10000'] } },
    { name: 'He knows a single one', in: { knows: ['00100', '10100', '01000', '00100', '00100'] } },
    { name: 'He knows somebody asked long before', in: { knows: ['01111', '00110', '00010', '10000', '00010'] } },
  ],
  large: [500],
  random(r, n) {
    const size = n || r.int(1, 6), often = r.pick([0.2, 0.5, 0.8])
    const table = r.list(size, (a) => r.list(size, (b) => (a !== b && r.chance(often) ? 1 : 0)))
    if (n || r.chance(0.75)) { const c = r.int(0, size - 1); for (let i = 0; i < size; i++) { table[c][i] = 0; if (i !== c) table[i][c] = 1 } }
    if (!n && size > 1 && r.chance(0.3)) { const a = r.int(0, size - 1), b = r.int(0, size - 2), k = b >= a ? b + 1 : b; table[a][k] = 1 - table[a][k] }
    return { knows: table.map((line) => line.join('')) }
  },
  // Everybody knows just those who come behind them, so each one looks good for a long time
  worst: (n) => ({ knows: upTo(n).map((a) => '0'.repeat(a + 1) + '1'.repeat(n - a - 1)) }),

  approaches: [
    {
      id: 'check-every-person',
      name: 'Check every person against all others',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n persons there can be two questions about each of the others. With 500 persons that is up to half a million.',
      idea: [
        'Take one person after the other and check both things: does this person know nobody, and do all others know them? As soon as one answer does not fit, go on to the next person.',
        'If a person passes every question, that is the captain. There can be only one, because a second one would have to know the first.',
      ],
      right: 'Each person is checked against exactly what the task asks for, with every other person on board. So whoever passes is the captain, and if nobody passes there is none.',
      use: 'For a small table that is there anyway. It is the task written down as a program, so it is good for checking.',
      views: { table: { type: 'grid', label: 'row: whom do they know. Column: who knows them', look: 'table' } },
      *steps({ knows }) {
        const n = knows.length, rows = rowsOf(knows)
        let asked = 0
        const old = []
        for (const p of upTo(n)) {
          const seen = []
          let why
          for (const q of upTo(n)) {
            if (q === p) continue
            asked++
            seen.push([p, q])
            if (knows[p][q] === '1') { why = `knows ${q}`; break }
            asked++
            seen.push([q, p])
            if (knows[q][p] === '0') { why = `is not known to ${q}`; break }
          }
          const lead = p ? '' : 'Wanted is somebody whom all know and who knows nobody. '
          const last = seen.at(-1)
          if (!why) {
            yield { at: ['person', 'found'], say: `${lead}Person ${p}: ${n > 1 ? 'the row has no 1, and all others have a 1 in the column. This is the captain' : 'there is nobody else on board, so this is the captain'}. Return ${p}.`, vars: { asked }, table: { rows, ...head(n), tone: { kept: [...old], good: seen } } }
            return p
          }
          yield { at: ['person', why.startsWith('knows') ? 'knows' : 'known'], say: `${lead}Person ${p} ${why}, so ${p} is not the captain. ${questions(seen.length)} ${seen.length === 1 ? 'was' : 'were'} needed to see that.`, vars: { asked }, table: { rows, ...head(n), tone: { kept: [...old], now: seen.slice(0, -1), bad: [last] } } }
          old.push(...seen)
        }
        yield { at: 'none', say: `Every person has failed at some question, so there is no captain. Return -1.`, vars: { asked }, table: { rows, ...head(n), tone: { kept: old } } }
        return -1
      },
      code: {
        python: `
def find_captain(knows):
    n = len(knows)
    for person in range(n):                    #@ person
        fits = True
        for other in range(n):
            if other == person:
                continue
            if knows[person][other] == "1":    #@ knows
                fits = False                   #@ knows
                break
            if knows[other][person] == "0":    #@ known
                fits = False                   #@ known
                break
        if fits:
            return person                      #@ found
    return -1                                  #@ none
`,
        js: `
function findCaptain(knows) {
  const n = knows.length;
  for (let person = 0; person < n; person++) { //@ person
    let fits = true;
    for (let other = 0; other < n && fits; other++) {
      if (other === person) continue;
      if (knows[person][other] === "1") fits = false;    //@ knows
      else if (knows[other][person] === "0") fits = false;         //@ known
    }
    if (fits) return person;                   //@ found
  }
  return -1;                                   //@ none
}
`,
        java: `
class Solution {
  static int findCaptain(String[] knows) {
    int n = knows.length;
    for (int person = 0; person < n; person++) {         //@ person
      boolean fits = true;
      for (int other = 0; other < n && fits; other++) {
        if (other == person) continue;
        if (knows[person].charAt(other) == '1') fits = false;      //@ knows
        else if (knows[other].charAt(person) == '0') fits = false; //@ known
      }
      if (fits) return person;                 //@ found
    }
    return -1;                                 //@ none
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int findCaptain(const vector<string>& knows) {
  int n = knows.size();
  for (int person = 0; person < n; person++) { //@ person
    bool fits = true;
    for (int other = 0; other < n && fits; other++) {
      if (other == person) continue;
      if (knows[person][other] == '1') fits = false;     //@ knows
      else if (knows[other][person] == '0') fits = false;          //@ known
    }
    if (fits) return person;                   //@ found
  }
  return -1;                                   //@ none
}
`,
      },
    },
    {
      id: 'one-out-per-question',
      name: 'Rule one person out with each question',
      time: 'O(n)', space: 'O(1)',
      cost: 'n - 1 questions leave one person, and at most 2 · (n - 1) more check this one. With 500 persons that is less than 1,500.',
      idea: [
        'Look at a single question: does `a` know `b`? If yes, `a` is out, because the captain knows nobody. If no, `b` is out, because everybody knows the captain. One of the two drops out **whatever the answer is**.',
        'So keep one person as `maybe` and ask whether they know the next one. If yes, the next one takes their place. If no, the next one is out and `maybe` stays. After one walk through all persons a single one is left.',
        'All others are out for certain. The one who is left has only not been ruled out yet, so check this person against everybody.',
      ],
      right: 'Nobody is ruled out without a proof: either they know somebody, or somebody does not know them. So if there is a captain, he is never the one who drops out and must be the one who is left. If the one who is left fails the check, everybody has failed, and there is no captain.',
      use: 'Always when questions are dear: when each entry has to be fetched from far away or worked out first.',
      views: { table: { type: 'grid', label: 'only the coloured entries have been looked at', look: 'table' }, crew: { type: 'row', label: 'the persons, faint ones are out', index: false } },
      *steps({ knows }) {
        const n = knows.length, rows = rowsOf(knows), out = [], old = []
        let maybe = 0, asked = 0
        const draw = (at, say, cells = {}, tone = {}, ends = {}) => ({ at, say, vars: { maybe, asked }, table: { rows, ...head(n), tone: { kept: [...old], ...cells } }, crew: { cells: upTo(n), tone: { gone: out, ...tone }, at: { maybe, ...ends } } })
        yield draw('begin', `Wanted is the captain: known to all, knows nobody. ${n > 1 ? 'Each question will rule one person out. Begin with 0 as the one who may be it.' : 'There is only person 0.'}`, {}, { now: [0] })
        for (let next = 1; next < n; next++) {
          asked++
          const before = maybe, yes = knows[maybe][next] === '1'
          out.push(yes ? maybe : next)
          if (yes) maybe = next
          yield draw(['ask', yes ? 'swap' : 'ask'].filter((x, i, all) => all.indexOf(x) === i), yes ? `Does ${before} know ${next}? Yes. The captain knows nobody, so ${before} is out. Now ${next} may be the captain.` : `Does ${before} know ${next}? No. Everybody knows the captain, so ${next} is out. ${before} stays.`, { now: [[before, next]] }, { now: [maybe] }, {})
          old.push([before, next])
        }
        const seen = []
        for (const other of upTo(n)) {
          if (other === maybe) continue
          asked++
          seen.push([maybe, other])
          const first = knows[maybe][other] === '1'
          if (!first) { asked++; seen.push([other, maybe]) }
          if (first || knows[other][maybe] === '0') {
            yield draw(['check', 'none'], `Only ${maybe} is left, but ${first ? `${maybe} knows ${other}` : `${other} does not know ${maybe}`}. So ${maybe} is out as well, and there is no captain: -1.`, { now: seen.slice(0, -1), bad: [seen.at(-1)] }, { gone: upTo(n).filter((x) => x !== maybe), bad: [maybe] })
            return -1
          }
        }
        yield draw(['check', 'found'], n > 1 ? `Only ${maybe} is left. Check against all others: ${maybe} knows nobody, and all know ${maybe}. So ${maybe} is the captain, return ${maybe}.` : 'Nobody else is on board, so there is nothing to check. Return 0.', { good: seen }, { good: [maybe] })
        return maybe
      },
      code: {
        python: `
def find_captain(knows):
    n = len(knows)
    maybe = 0                                  #@ begin
    for other in range(1, n):
        if knows[maybe][other] == "1":         #@ ask
            maybe = other                      #@ swap

    for other in range(n):
        if other == maybe:
            continue
        if knows[maybe][other] == "1" or knows[other][maybe] == "0":   #@ check
            return -1                          #@ none
    return maybe                               #@ found
`,
        js: `
function findCaptain(knows) {
  const n = knows.length;
  let maybe = 0;                               //@ begin
  for (let other = 1; other < n; other++) {
    if (knows[maybe][other] === "1") {         //@ ask
      maybe = other;                           //@ swap
    }
  }

  for (let other = 0; other < n; other++) {
    if (other === maybe) continue;
    if (knows[maybe][other] === "1" || knows[other][maybe] === "0") {   //@ check
      return -1;                               //@ none
    }
  }
  return maybe;                                //@ found
}
`,
        java: `
class Solution {
  static int findCaptain(String[] knows) {
    int n = knows.length;
    int maybe = 0;                             //@ begin
    for (int other = 1; other < n; other++) {
      if (knows[maybe].charAt(other) == '1') { //@ ask
        maybe = other;                         //@ swap
      }
    }

    for (int other = 0; other < n; other++) {
      if (other == maybe) continue;
      if (knows[maybe].charAt(other) == '1' || knows[other].charAt(maybe) == '0') {   //@ check
        return -1;                             //@ none
      }
    }
    return maybe;                              //@ found
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int findCaptain(const vector<string>& knows) {
  int n = knows.size();
  int maybe = 0;                               //@ begin
  for (int other = 1; other < n; other++) {
    if (knows[maybe][other] == '1') {          //@ ask
      maybe = other;                           //@ swap
    }
  }

  for (int other = 0; other < n; other++) {
    if (other == maybe) continue;
    if (knows[maybe][other] == '1' || knows[other][maybe] == '0') {   //@ check
      return -1;                               //@ none
    }
  }
  return maybe;                                //@ found
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns the one who is left without a check',
      js: `
function findCaptain(knows) {
  let maybe = 0;
  for (let other = 1; other < knows.length; other++) if (knows[maybe][other] === "1") maybe = other;
  return maybe;
}
`,
    },
    {
      name: 'Looks only for somebody who knows nobody',
      js: `
function findCaptain(knows) {
  return knows.findIndex((line) => !line.includes("1"));
}
`,
    },
    {
      name: 'Looks only for somebody whom all the others know',
      js: `
function findCaptain(knows) {
  for (let p = 0; p < knows.length; p++) if (knows.every((line, a) => a === p || line[p] === "1")) return p;
  return -1;
}
`,
    },
    {
      name: 'Drops the wrong one of the two after a question',
      js: `
function findCaptain(knows) {
  let maybe = 0;
  for (let other = 1; other < knows.length; other++) if (knows[maybe][other] === "0") maybe = other;
  for (let other = 0; other < knows.length; other++) if (other !== maybe && (knows[maybe][other] === "1" || knows[other][maybe] === "0")) return -1;
  return maybe;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the check at the end', text: 'The walk always leaves somebody, also on a ship without a captain. It only proves that all others are out. Whether the last one fits has to be asked.', wrong: 'Returns the one who is left without a check', shows: { knows: ['00', '00'] } },
    { title: 'Checking only one of the two conditions', text: 'Knowing nobody is not enough: a stranger whom nobody has noticed knows nobody either. The captain also has to be known to every single one.', wrong: 'Looks only for somebody who knows nobody', shows: { knows: ['010', '000', '000'] } },
    { title: 'Falling for somebody popular', text: 'A person whom all others know may still know one of them. Then it is not the captain, and there is none at all: he would have to be somebody whom this person knows, but who does not know them.', wrong: 'Looks only for somebody whom all the others know', shows: { knows: ['01', '10'] } },
    { title: 'Mixing up who drops out', text: 'You ask whether `a` knows `b`. A yes speaks against `a`, because the captain knows nobody. A no speaks against `b`, because everybody knows the captain. Turned round, the walk throws out the captain himself.', wrong: 'Drops the wrong one of the two after a question', shows: { knows: ['01', '00'] } },
  ],
  questions: [
    { q: 'Why can there be only one?', a: 'Suppose there were two. The first would have to know the second, because everybody knows him. But the first knows nobody. So the two conditions exclude each other for a second person.' },
    { q: 'Is it possible with even fewer questions?', a: 'A little. Some answers of the check are known already from the walk, so those need not be asked again. That saves about log n questions if you let the persons compete in pairs, as in a tournament. It stays O(n).' },
    { q: 'What has this to do with graphs?', a: 'Draw an arrow from a to b when a knows b. The captain is a point where an arrow comes in from every other point and none leaves. Such a point is called a universal sink.' },
    { q: 'Where else does this way of ruling out help?', a: 'Whenever one comparison can strike out one of two candidates for good. The value that fills more than half of a list is found in a similar way: strike out two entries with different values at a time, until only one value is left or none. Then count in the whole list whether this value fills more than half.' },
    { q: 'What if I only have a list of who knows whom?', a: 'Then count for each person how many arrows come in and how many go out, in one walk through the list. The captain has n - 1 coming in and none going out. That takes as long as the list is.' },
    { q: 'Does it matter with whom I begin?', a: 'No. Whoever is asked about whom, one of the two drops out with a proof. The captain survives every order, and his check always takes 2 · (n - 1) questions. If there is no captain, the check ends at the first answer that does not fit, and that can come early or late.' },
  ],
  related: ['value-that-fills-more-than-half', 'neighbour-lists-from-links', 'who-can-reach-whom'],
}
