const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const OURS = ['Ada', 'Ben', 'Cleo', 'Dan']
const THEIRS = ['Uma', 'Vic', 'Wes', 'Zoe']
const widthOf = (xs) => Math.max(4, Math.max(...xs).toString(2).length)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const setOf = (x, width) => bitsOf(x, width).flatMap((b, c) => (b ? [2 ** (width - 1 - c)] : []))
const sports = (x, width) => { const on = setOf(x, width); return on.length > 4 ? `${on.length} sports` : listed(on) }
const named = (names, xs) => xs.map((x, i) => `${names[i]} ${x}`)
// above narrow columns: name and number, or the first letter and the number, or only the name
const short = (names, xs) => [(n, x) => `${n} ${x}`, (n, x) => `${n[0]} ${x}`, (n) => n].map((form) => xs.map((x, i) => form(names[i], x))).find((list) => list.every((t) => t.length < 6))
const lit = (r, x, width) => bitsOf(x, width).flatMap((b, c) => (b ? [[r, c]] : []))

export default {
  rank: 802,
  title: 'XOR over all ANDs between two lists',
  also: ['xor of all pairs bitwise and', 'xor sum of all pairs and', 'bitwise and of every pair from two arrays'],
  level: 'medium',
  tags: ['bit tricks', 'counting', 'maths'],
  topics: [],
  about: 'Combine every number of one list with every number of another by AND, and take the XOR of all the results.',

  task: [
    'Two schools meet for a day, and every pupil of ours talks once with every pupil of theirs. The sports are worth 1, 2, 4, 8 and so on. The number of a pupil is the sum of the sports this pupil likes: 7 is 4 + 2 + 1. For each sport that both of them like, the two hang up a ribbon in the colour of this sport.',
    'In the evening equal ribbons are tied together in twos. So of each colour at most one is left over. Add up the sports that have a ribbon left over, and return the sum.',
    'In numbers: combine each number of `ours` with each number of `theirs` by AND, written `&`, and take the XOR, written `^`, of all the results.',
  ],
  call: {
    name: 'leftOver',
    takes: {
      ours: { type: 'int[]', label: 'Our pupils', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 4 },
      theirs: { type: 'int[]', label: 'Their pupils', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 4 },
    },
    gives: 'int',
  },
  examples: [
    { in: { ours: [2, 7, 11], theirs: [6, 14, 15] }, out: 6, why: 'There are 2 ribbons for sport 8, 3 for sport 4, 9 for sport 2 and 2 for sport 1. One is left over for 4 and one for 2, because 3 and 9 are odd.' },
    { in: { ours: [5, 5], theirs: [7] }, out: 0, why: 'Two pupils with the same number hang up the same ribbons. So every ribbon finds a partner.' },
    { in: { ours: [1, 2], theirs: [3, 4] }, out: 3, why: '1 & 3 is 1, 2 & 3 is 2, and with the 4 nobody has a sport in common. The ribbons 1 and 2 are different, so both are left over.' },
    { in: { ours: [12], theirs: [10] }, out: 8, why: 'One meeting only. 12 is 8 + 4 and 10 is 8 + 2, so both like sport 8.' },
  ],
  limits: [
    { is: '1 to 50,000 pupils in each school', so: 'That makes up to 2.5 billion meetings. Reading both lists once takes only 100,000 steps.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'These are at most 30 sports, so 30 walks through both lists are no problem.' },
  ],
  hints: [
    'Look at one sport alone. If 3 of ours and 2 of theirs like it, how many ribbons of its colour are there? Is one left over?',
    'When is a product of two numbers odd? And how does XOR tell you whether something was there an odd number of times?',
    'Imagine one single pupil who leaves the same ribbons over as our whole school. Which sports would this pupil have to like?',
  ],
  asks: {
    views: { pupils: { type: 'grid', label: 'one row for each pupil, 1 is a sport they like' } },
    *steps({ ours, theirs }) {
      const rows = [...ours, ...theirs].map((x) => bitsOf(x, 4))
      const draw = (say, counts, tone) => ({ say, pupils: { rows: [...rows, counts], top: worthOf(4), left: [...named(OURS, ours), ...named(THEIRS, theirs), 'ribbons'], tone } })
      yield draw('Three pupils of ours, Ada to Cleo, and three of theirs, Uma to Wes. Cleo has the number 11, so she likes the sports 8, 2 and 1.', ['', '', '', ''], { now: range(0, 4).map((c) => [2, c]) })
      yield draw('Ada and Uma talk. Both like sport 2, so they hang up one ribbon for it. Uma likes 4 as well, but Ada does not.', [0, 0, 1, 0], { good: [[0, 2], [3, 2], [6, 2]], bad: [[3, 1]] })
      yield draw('Ben and Uma both like 4 and 2. Now there are two ribbons for sport 2, and they can be tied together.', [0, 1, 2, 0], { good: [[1, 1], [1, 2], [3, 1], [3, 2], [6, 1], [6, 2]] })
      yield draw('After all 9 meetings there are 2 ribbons for 8, 3 for 4 and 2 for 1. Everybody likes sport 2, so there are 9 ribbons for it.', [2, 3, 9, 2], { now: range(0, 4).map((c) => [6, c]) })
      yield draw('The two ribbons for 8 are tied together, and so are the two for 1. Nothing is left over of these colours.', [2, 3, 9, 2], { kept: [[6, 0], [6, 3]] })
      yield draw('3 and 9 are odd. So one ribbon for 4 and one for 2 are left over. 4 + 2 = 6, return 6.', [2, 3, 9, 2], { good: [[6, 1], [6, 2]] })
    },
  },
  hidden: [
    { name: 'Nobody likes any sport', in: { ours: [0], theirs: [0, 0] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'No sport in common', in: { ours: [8, 4], theirs: [2, 1] }, breaks: 'Code that is content with one odd number of fans.', catches: ['One odd number of fans is enough'] },
    { name: 'Two equal pupils on both sides', in: { ours: [3, 3], theirs: [3, 3] }, breaks: 'Code that never ties two ribbons.', catches: ['Never ties two ribbons'] },
    { name: 'Three equal pupils on both sides', in: { ours: [5, 5, 5], theirs: [5, 5, 5] }, breaks: 'Code that hangs up a ribbon when only one of the two likes the sport.', catches: ['Hangs up a ribbon when only one of the two likes the sport'] },
    { name: 'One of ours, four of theirs', in: { ours: [9], theirs: [1, 8, 9, 12] }, breaks: 'Code that lets only pupils at the same place meet.', catches: ['Never ties two ribbons', 'Lets only pupils at the same place meet', 'One odd number of fans is enough', 'Hangs up a ribbon when only one of the two likes the sport'] },
    { name: 'The largest numbers', in: { ours: [1000000000, 536870912, 999999999], theirs: [999999999] }, breaks: 'Code that never ties two ribbons, or that lets only pupils at the same place meet.', catches: ['Never ties two ribbons', 'Lets only pupils at the same place meet', 'One odd number of fans is enough', 'Hangs up a ribbon when only one of the two likes the sport'] },
    { name: 'Eleven against seven', in: { ours: Array(11).fill(6), theirs: [6, 6, 6, 6, 6, 3, 3] }, breaks: 'Code that hangs up a ribbon when only one of the two likes the sport.', catches: ['Hangs up a ribbon when only one of the two likes the sport'] },
    { name: 'Different pupils, nothing left over', in: { ours: [1, 2, 3], theirs: [5, 6, 7] }, breaks: 'Code that is content with one odd number of fans, or that never ties two ribbons.', catches: ['Never ties two ribbons', 'One odd number of fans is enough', 'Hangs up a ribbon when only one of the two likes the sport'] },
    { name: 'Only the largest number', in: { ours: [1000000000], theirs: [1000000000] }, breaks: 'Code that leaves out the highest binary digits.', catches: ['Hangs up a ribbon when only one of the two likes the sport'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Go through every meeting” runs out of time here in Python.', catches: ['every-meeting: python', 'Lets only pupils at the same place meet', 'One odd number of fans is enough'], near: ['every-meeting: js, java, cpp'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Go through every meeting” runs out of time here in Python.', catches: ['every-meeting: python', 'Lets only pupils at the same place meet', 'One odd number of fans is enough'], near: ['every-meeting: js, java, cpp'] },
  ],
  random: (r, n) => ({ ours: r.ints(n ?? r.int(1, 4), 0, n ? 1000000000 : 15), theirs: r.ints(n ?? r.int(1, 4), 0, n ? 1000000000 : 15) }),
  worst: (n) => ({ ours: range(0, n).map((i) => 1000000000 - i), theirs: range(0, n).map((i) => 536870912 + 3 * i) }),

  approaches: [
    {
      id: 'every-meeting',
      name: 'Go through every meeting',
      time: 'O(n · m)', space: 'O(1)', growth: false,
      cost: 'n and m are the numbers of pupils in the two schools. For 50,000 on each side there are 2.5 billion meetings.',
      idea: [
        'Let each pupil `x` of ours meet each pupil `y` of theirs. `x & y` keeps the sports that both like, and that is one ribbon for each of them.',
        'Nobody has to wait for the evening. Tie a new ribbon at once when there is an equal one without a partner. If there is none, the new one stays alone for now.',
        '`left` holds the sports that have a ribbon without a partner. `left ^ (x & y)` does the tying for all sports in one step: XOR has a 1 where exactly one of the two numbers has a 1.',
      ],
      right: 'It does not matter which equal ribbons are tied, nor when. With every new ribbon of a colour the place in `left` changes, from 0 to 1 or from 1 to 0. So at the end it is 1 exactly for the colours with an odd number of ribbons, and these are the ones with a ribbon left over.',
      use: 'For lists of some thousand numbers, and to check the faster ways.',
      views: { table: { type: 'grid', label: 'what each of ours and theirs have in common' }, ribbons: { type: 'grid', label: 'this meeting, and the ribbons left over' } },
      *steps({ ours, theirs }) {
        const width = widthOf([...ours, ...theirs]), rows = ours.map(() => theirs.map(() => ''))
        let left = 0
        const draw = (at, say, meeting, tone = {}, spot = []) => ({
          at, say, vars: { left },
          table: { rows: rows.map((r) => [...r]), top: short(THEIRS, theirs), left: named(OURS, ours), tone: { now: spot } },
          ribbons: { rows: [...(meeting ? meeting.map((x) => bitsOf(x, width)) : range(0, 3).map(() => Array(width).fill(''))), bitsOf(left, width)], top: worthOf(width), left: ['ours', 'theirs', 'both', 'left'], tone },
        })
        yield draw('begin', `${ours.length * theirs.length === 1 ? 'There is one meeting' : `${ours.length} · ${theirs.length} = ${ours.length * theirs.length} meetings, one after the other`}. So far no ribbon hangs there, and \`left\` is 0.`, null)
        for (const [i, x] of ours.entries()) for (const [j, y] of theirs.entries()) {
          const both = x & y, tied = both & left, fresh = both & ~left, one = (v) => setOf(v, width).length === 1
          left ^= both
          rows[i][j] = both
          const what = !both ? 'have no sport in common. No new ribbon.' : `both like ${sports(both, width)}.${tied ? ` The ribbon${one(tied) ? '' : 's'} for ${sports(tied, width)} ${one(tied) ? 'finds a partner and is' : 'find partners and are'} tied.` : ''}${fresh ? ` ${tied ? 'The' : one(fresh) ? 'This' : 'These'} ribbon${one(fresh) ? '' : 's'}${tied ? ` for ${sports(fresh, width)}` : ''} ${one(fresh) ? 'has' : 'have'} no partner yet.` : ''}`
          yield draw('meet', `${OURS[i]} and ${THEIRS[j]} ${what}`, [x, y, both], { now: [...lit(0, both, width), ...lit(1, both, width)], kept: lit(2, tied, width), good: [...lit(2, fresh, width), ...lit(3, left, width)] }, [[i, j]])
        }
        yield draw('done', left ? `All meetings are over. ${setOf(left, width).length > 1 ? 'Ribbons are' : 'One ribbon is'} left over for ${sports(left, width)}. The answer is ${left}.` : 'All meetings are over, and every ribbon has found a partner. The answer is 0.', null, { good: lit(3, left, width) })
        return left
      },
      code: {
        python: `
def left_over(ours, theirs):
    left = 0                 #@ begin
    for x in ours:
        for y in theirs:
            left ^= x & y    #@ meet
    return left              #@ done
`,
        js: `
function leftOver(ours, theirs) {
  let left = 0;                //@ begin
  for (const x of ours) {
    for (const y of theirs) {
      left ^= x & y;           //@ meet
    }
  }
  return left;                 //@ done
}
`,
        java: `
class Solution {
  static int leftOver(int[] ours, int[] theirs) {
    int left = 0;              //@ begin
    for (int x : ours) {
      for (int y : theirs) {
        left ^= x & y;         //@ meet
      }
    }
    return left;               //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int leftOver(const vector<int>& ours, const vector<int>& theirs) {
  int left = 0;                //@ begin
  for (int x : ours) {
    for (int y : theirs) {
      left ^= x & y;           //@ meet
    }
  }
  return left;                 //@ done
}
`,
      },
    },
    {
      id: 'one-sport-at-a-time',
      name: 'Count the fans of each sport',
      time: 'O((n + m) · b)', space: 'O(1)', growth: false,
      cost: 'b is the number of sports, 30 here. For each of them both lists are read once. For 100,000 pupils in all that makes 3 million steps.',
      idea: [
        'Look at one sport alone, and lay its ribbons out in rows: one row for each fan in our school, and in it one ribbon for each fan in theirs.',
        'All rows are equal. So take two of them and tie them ribbon by ribbon. If the number of rows is even, nothing is left over. If it is odd, one row stays.',
        'In this row the ribbons are tied with each other, again in twos. One is left over only when their number is odd too. So a sport counts exactly when both schools have an odd number of fans. If it counts, its worth is added to `left`.',
        '`ourFans` and `theirFans` count them. `1 << place` is the worth of the `sport`, a 1 with `place` zeros behind it, and `x & sport` tells whether pupil `x` likes it.',
      ],
      right: 'With p fans here and q fans there, p · q ribbons are hung up. A product is odd only when both factors are odd. The sports have different colours, so each of them can be looked at alone, and those with an odd product are added up.',
      use: 'When you also need the numbers of ribbons, for example for the plain sum of all results. Looking at each place of the numbers alone helps with most questions about AND, OR and XOR over many pairs.',
      views: { rows: { type: 'grid', label: 'ribbons of one sport, equal letters are tied' }, fans: { type: 'grid', label: 'fans in both schools, and what is left over' } },
      *steps({ ours, theirs }) {
        const width = widthOf([...ours, ...theirs]), blank = () => ours.map(() => theirs.map(() => ''))
        const fans = [Array(width).fill(''), Array(width).fill(''), Array(width).fill('')], LETTERS = 'abcdefghijklmnop'
        let left = 0, told = { rows: false, row: false }
        const draw = (at, say, c, cells, tone = {}, end = {}) => ({
          at, say, vars: { left },
          rows: { rows: cells, top: short(THEIRS, theirs), left: named(OURS, ours), tone },
          fans: { rows: fans.map((r) => [...r]), top: worthOf(width), left: ['ours', 'theirs', 'left'], tone: c < 0 ? end : { now: [[0, c], [1, c]], ...(fans[2][c] === '' ? {} : { [fans[2][c] ? 'good' : 'bad']: [[2, c]] }) } },
        })
        yield draw('begin', 'Take one sport after the other, from the largest. Count its fans in both schools.', -1, blank())
        for (const [c, sport] of worthOf(width).entries()) {
          const a = range(0, ours.length).filter((i) => ours[i] & sport), b = range(0, theirs.length).filter((j) => theirs[j] & sport), p = a.length, q = b.length
          fans[0][c] = p
          fans[1][c] = q
          if (!p || !q) {
            fans[2][c] = 0
            yield draw('count', `Sport ${sport}: nobody ${p ? 'of theirs' : q ? 'of ours' : 'at all'} likes it. So there is no ribbon of this colour.`, c, blank())
            continue
          }
          const cells = blank()
          for (const i of a) for (const j of b) cells[i][j] = sport
          yield draw('count', `Sport ${sport}: ${p} of ours like${p === 1 ? 's' : ''} it and ${q} of theirs. That makes ${p} row${p === 1 ? '' : 's'} with ${q} ribbon${q === 1 ? '' : 's'}${p === 1 ? '' : ' each'}.`, c, cells, { now: a.flatMap((i) => b.map((j) => [i, j])) })
          const tied = blank()
          let k = 0
          for (let r = 0; r + 1 < p; r += 2) for (const j of b) { tied[a[r]][j] = LETTERS[k]; tied[a[r + 1]][j] = LETTERS[k++] }
          const good = []
          if (p % 2) {
            for (let s = 0; s + 1 < q; s += 2) { tied[a[p - 1]][b[s]] = LETTERS[k]; tied[a[p - 1]][b[s + 1]] = LETTERS[k++] }
            if (q % 2) { tied[a[p - 1]][b[q - 1]] = 'left'; good.push([a[p - 1], b[q - 1]]) }
          }
          const odd = p % 2 && q % 2
          if (odd) left += sport
          fans[2][c] = odd ? 1 : 0
          const pairRows = p === 2 ? 'The two rows are equal, so tie them ribbon by ribbon' : `All ${p} rows are equal. Take them in twos and tie them ribbon by ribbon`
          const say = p % 2 === 0
            ? `${told.rows ? 'An even number of rows, so tie them ribbon by ribbon' : pairRows}. Nothing is left over.`
            : `${p > 1 ? `Tie two of the rows ribbon by ribbon. One row stays, with ${q} ribbon${q === 1 ? '' : 's'}. ` : ''}${q === 1 ? `${p > 1 ? 'It' : 'A single ribbon'} has no partner, so it is left over.` : odd ? `${p > 1 ? 'Tie two of them' : 'Tie two ribbons of this row'}, and one is left over.` : `${p > 1 ? 'Tie these' : 'Tie the ribbons of this row'} in twos. Nothing is left over.`}`
          told.rows ||= p % 2 === 0
          yield draw(odd ? ['tie', 'keep'] : 'tie', `${say}${odd ? ` So sport ${sport} counts: \`left\` is ${left - sport} + ${sport} = ${left}.` : ''}`, c, tied, { good, kept: tied.flatMap((r, i) => r.flatMap((x, j) => (x && x !== 'left' ? [[i, j]] : []))) })
        }
        yield draw('done', `All sports are looked at. ${left ? 'Only where both numbers of fans are odd, a ribbon is left over.' : 'No sport has an odd number of fans in both schools.'} The answer is ${left}.`, -1, blank(), {}, { good: lit(2, left, width) })
        return left
      },
      code: {
        python: `
def left_over(ours, theirs):
    left = 0                                          #@ begin
    for place in range(29, -1, -1):
        sport = 1 << place
        our_fans = sum(1 for x in ours if x & sport)      #@ count
        their_fans = sum(1 for y in theirs if y & sport)  #@ count
        if our_fans % 2 == 1 and their_fans % 2 == 1:     #@ tie
            left += sport                             #@ keep
    return left                                       #@ done
`,
        js: `
function leftOver(ours, theirs) {
  let left = 0;                                 //@ begin
  for (let place = 29; place >= 0; place--) {
    const sport = 1 << place;
    let ourFans = 0, theirFans = 0;
    for (const x of ours) if (x & sport) ourFans++;       //@ count
    for (const y of theirs) if (y & sport) theirFans++;   //@ count
    if (ourFans % 2 === 1 && theirFans % 2 === 1) {   //@ tie
      left += sport;                            //@ keep
    }
  }
  return left;                                  //@ done
}
`,
        java: `
class Solution {
  static int leftOver(int[] ours, int[] theirs) {
    int left = 0;                               //@ begin
    for (int place = 29; place >= 0; place--) {
      int sport = 1 << place;
      int ourFans = 0, theirFans = 0;
      for (int x : ours) if ((x & sport) != 0) ourFans++;       //@ count
      for (int y : theirs) if ((y & sport) != 0) theirFans++;   //@ count
      if (ourFans % 2 == 1 && theirFans % 2 == 1) {   //@ tie
        left += sport;                          //@ keep
      }
    }
    return left;                                //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int leftOver(const vector<int>& ours, const vector<int>& theirs) {
  int left = 0;                                 //@ begin
  for (int place = 29; place >= 0; place--) {
    int sport = 1 << place;
    int ourFans = 0, theirFans = 0;
    for (int x : ours) if (x & sport) ourFans++;       //@ count
    for (int y : theirs) if (y & sport) theirFans++;   //@ count
    if (ourFans % 2 == 1 && theirFans % 2 == 1) {   //@ tie
      left += sport;                            //@ keep
    }
  }
  return left;                                  //@ done
}
`,
      },
    },
    {
      id: 'two-stand-ins',
      name: 'Let one pupil stand in for each school',
      time: 'O(n + m)', space: 'O(1)', growth: false,
      cost: 'Every number is read once. For two schools with 50,000 pupils these are 100,000 steps instead of 2.5 billion.',
      idea: [
        'Uma meets everybody of ours. A sport that she likes leaves a ribbon over only when an odd number of ours like it. So for Uma our whole school could be replaced by one single pupil, who likes exactly the sports with an odd number of fans.',
        'This stand-in does not depend on Uma. It is the right one for everybody of theirs.',
        'XOR finds it: with each fan the number changes between even and odd, and `^` changes the place between 0 and 1. So `ourOne` is the XOR of all numbers in `ours`.',
        'The same works from the other side: `theirOne` stands in for all of theirs. What is left of all the meetings is a single one, `ourOne & theirOne`.',
      ],
      right: 'For two numbers a and b of ours and a number y of theirs, (a & y) ^ (b & y) is the same as (a ^ b) & y. Where y has a 1, both sides are a ^ b. Where y has a 0, both sides are 0. It is like taking a factor out of brackets: 2 · 4 + 3 · 4 = (2 + 3) · 4. Do this for all of ours, and then in the same way for all of theirs, and only one AND remains.',
      use: 'As the usual answer. Whenever something is added up over all pairs from two lists, try whether each list can be put together first.',
      views: { schools: { type: 'grid', label: 'rows ours and theirs: 1 is an odd number of fans' } },
      *steps({ ours, theirs }) {
        const width = widthOf([...ours, ...theirs]), n = ours.length, m = theirs.length, none = Array(width).fill('')
        let ourOne = 0, theirOne = 0, left = null, seen = 0
        const draw = (at, say, tone = {}) => ({
          at, say, vars: { ourOne, theirOne },
          schools: { rows: [...ours.map((x) => bitsOf(x, width)), bitsOf(ourOne, width), ...theirs.map((x) => bitsOf(x, width)), seen ? bitsOf(theirOne, width) : none, left === null ? none : bitsOf(left, width)], top: worthOf(width), left: [...named(OURS, ours), 'ours', ...named(THEIRS, theirs), 'theirs', 'left'], tone },
        })
        yield draw('begin', `Uma meets all of ours. A sport she likes leaves a ribbon over only if an odd number of ours like it. Which sports are these? Note them in the row “ours”.`)
        for (const [who, list, names, base] of [['ours', ours, OURS, 0], ['theirs', theirs, THEIRS, n + 1]]) {
          let one = 0
          for (const [i, x] of list.entries()) {
            const odd = x & ~one, even = x & one
            one ^= x
            if (base) { theirOne = one; seen = 1 } else ourOne = one
            const lead = base && !i ? 'Now the same with their school. ' : ''
            const change = !x ? 'likes no sport. Nothing changes.' : `likes ${sports(x, width)}.${odd ? ` ${!i ? 'One fan is an odd number.' : `Odd now: ${sports(odd, width)}.`}` : ''}${even ? ` Even again: ${sports(even, width)}.` : ''}`
            yield draw(base ? 'theirs' : 'ours', `${lead}${names[i]} ${change}`, { now: lit(base + i, x, width), good: lit(base + list.length, one, width), bad: lit(base + list.length, even, width) })
          }
          if (!base) yield draw([], ourOne ? `An invented pupil who likes ${sports(ourOne, width)} leaves the same ribbons over as our whole school. ${setOf(ourOne, width).length > 1 ? `The number is ${setOf(ourOne, width).join(' + ')} = ${ourOne}, that is \`ourOne\`` : `That is \`ourOne\`, the number ${ourOne}`}.` : `Every sport has an even number of fans in our school. A pupil who likes no sport can stand in for all of ours.`, { good: lit(n, ourOne, width) })
        }
        left = ourOne & theirOne
        yield draw('done', `\`theirOne\` is ${theirOne}, an invented pupil too. One meeting of the two is enough: ${left ? `both like ${sports(left, width)}, so ${ourOne} & ${theirOne} is ${left}` : `they share no sport, so ${ourOne} & ${theirOne} is 0`}. The answer is ${left}.`, { now: [...lit(n, left, width), ...lit(n + m + 1, left, width)], good: lit(n + m + 2, left, width) })
        return left
      },
      code: {
        python: `
def left_over(ours, theirs):
    our_one = their_one = 0        #@ begin
    for x in ours:
        our_one ^= x               #@ ours
    for y in theirs:
        their_one ^= y             #@ theirs
    return our_one & their_one     #@ done
`,
        js: `
function leftOver(ours, theirs) {
  let ourOne = 0, theirOne = 0;    //@ begin
  for (const x of ours) {
    ourOne ^= x;                   //@ ours
  }
  for (const y of theirs) {
    theirOne ^= y;                 //@ theirs
  }
  return ourOne & theirOne;        //@ done
}
`,
        java: `
class Solution {
  static int leftOver(int[] ours, int[] theirs) {
    int ourOne = 0, theirOne = 0;  //@ begin
    for (int x : ours) {
      ourOne ^= x;                 //@ ours
    }
    for (int y : theirs) {
      theirOne ^= y;               //@ theirs
    }
    return ourOne & theirOne;      //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int leftOver(const vector<int>& ours, const vector<int>& theirs) {
  int ourOne = 0, theirOne = 0;    //@ begin
  for (int x : ours) {
    ourOne ^= x;                   //@ ours
  }
  for (int y : theirs) {
    theirOne ^= y;                 //@ theirs
  }
  return ourOne & theirOne;        //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never ties two ribbons',
      js: `
function leftOver(ours, theirs) {
  let left = 0;
  for (const x of ours) for (const y of theirs) left |= x & y;
  return left;
}
`,
    },
    {
      name: 'Lets only pupils at the same place meet',
      js: `
function leftOver(ours, theirs) {
  let left = 0;
  for (let i = 0; i < Math.min(ours.length, theirs.length); i++) left ^= ours[i] & theirs[i];
  return left;
}
`,
    },
    {
      name: 'One odd number of fans is enough',
      js: `
function leftOver(ours, theirs) {
  const one = (list) => list.reduce((a, b) => a ^ b, 0);
  return one(ours) | one(theirs);
}
`,
    },
    {
      name: 'Hangs up a ribbon when only one of the two likes the sport',
      js: `
function leftOver(ours, theirs) {
  let left = 0;
  for (const x of ours) for (const y of theirs) left ^= x ^ y;
  return left;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that equal ribbons go away in twos', text: 'With OR a sport counts as soon as two pupils have it in common. Here 5 & 7 comes up twice, so all its ribbons find a partner and nothing is left over.', wrong: 'Never ties two ribbons', shows: { ours: [5, 5], theirs: [7] } },
    { title: 'Going through both lists side by side', text: 'Everybody meets everybody. The first of ours also talks with the second of theirs, not only with the first.', wrong: 'Lets only pupils at the same place meet', shows: { ours: [1, 2], theirs: [3, 4] } },
    { title: 'Looking at one school only', text: 'An odd number of fans on one side is not enough. If 1 of ours and 2 of theirs like a sport, there are 2 ribbons, and they are tied together.', wrong: 'One odd number of fans is enough', shows: { ours: [1], theirs: [1, 1] } },
    { title: 'Mixing up the two signs', text: 'AND belongs to a single meeting, XOR to the tying of the ribbons. So the numbers of one school are put together with `^`, and only the two stand-ins with `&`. With the signs the other way round, 12 and 10 would give 6 and not 8.' },
  ],
  questions: [
    { q: 'How do I get the plain sum of all results?', a: 'Then the counts matter and not only whether they are odd. For each sport multiply the fans of both schools and the worth of the sport, and add this up. For the first example that is 8 · 2 + 4 · 3 + 2 · 9 + 1 · 2 = 48.' },
    { q: 'What if the pupils of one school talk with each other?', a: 'If k pupils of the school like a sport, there are k · (k − 1) / 2 ribbons for it. This is odd when k leaves the remainder 2 or 3 after dividing it by 4. So a single XOR is not enough, count the fans of each sport.' },
    { q: 'What if there is a ribbon as soon as one of the two likes the sport?', a: 'That is OR instead of AND, and `x | y` is the same as `x ^ y ^ (x & y)`. The last part is the answer of this page. From the first part `ourOne` stays only if their school has an odd number of pupils, and `theirOne` only if ours has.' },
    { q: 'Does it matter when the ribbons are tied?', a: 'No. XOR gives the same result in every order and with any brackets. That is why the numbers of each school may be put together first.' },
  ],
  related: ['bit-differences-over-all-pairs', 'number-without-a-partner', 'add-up-the-xor-of-all-selections', 'and-of-a-whole-range'],
}
