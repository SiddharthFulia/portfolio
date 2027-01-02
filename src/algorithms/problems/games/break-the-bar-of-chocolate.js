const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const known = ({ rows, columns, people }) => Number((BigInt(rows) * BigInt(columns) - 2n) % BigInt(people)) + 1
const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`

export default {
  rank: 23001,
  title: 'Break the bar of chocolate',
  also: ['chocolate bar puzzle', 'break a chocolate bar into squares', 'who makes the last break', 'game without a choice'],
  level: 'easy',
  sections: ['numbers'],
  parts: { games: 'first-moves' },
  tags: ['game theory', 'maths', 'remainders'],
  topics: [],
  about: 'Friends break a bar of chocolate piece by piece, and whoever makes the last break wins. Who is it, and can anybody change that?',

  task: [
    'A bar of chocolate has `rows` times `columns` squares. Some `people` sit around it and take turns. Person 1 begins, and after the last person it is person 1 again. In a turn you take one piece from the table and break it into two, along one of its lines and all the way through.',
    'A single square cannot be broken. Whoever makes the last break gets the sticker from the wrapper, and everybody plays as well as they can for it. Return the number of the person who gets it. If the bar is a single square from the start, nobody can break anything, and the answer is 0.',
  ],
  call: {
    name: 'lastBreaker',
    takes: {
      rows: { type: 'int', label: 'Rows of squares', min: 1, max: 1000000000, most: 4 },
      columns: { type: 'int', label: 'Columns of squares', min: 1, max: 1000000000, most: 4 },
      people: { type: 'int', label: 'People', min: 2, max: 1000, most: 9 },
    },
    gives: 'int',
  },
  examples: [
    { in: { rows: 2, columns: 3, people: 3 }, out: 2, why: 'It takes 5 breaks until only single squares are left. They are made by the persons 1, 2, 3, 1 and 2.' },
    { in: { rows: 3, columns: 3, people: 4 }, out: 4, why: 'Here it takes 8 breaks. Everybody makes two of them, and person 4 makes the last one.' },
    { in: { rows: 1, columns: 1, people: 2 }, out: 0, why: 'The bar is a single square. There is nothing to break.' },
  ],
  limits: [
    { is: '1 to 1,000,000,000 rows and as many columns', so: 'That can be a billion times a billion squares, too many to play the game and too many for 32 bits.' },
    { is: '2 to 1,000 people', so: 'The same person has a turn every `people` breaks, so a remainder tells whose turn it is.' },
  ],
  hints: [
    'Draw a bar of 2 by 3 squares and break it in two quite different ways. Count the breaks both times.',
    'Before the first break one piece lies on the table. How many lie there after one break, and how many after two?',
    'You know how many pieces there are at the end, so you know how many breaks it took. Now let the people count off.',
  ],
  asks: {
    views: { bar: { type: 'grid', look: 'table', label: 'the bar: equal numbers are one piece' } },
    *steps({ rows, columns }) {
      const draw = (say, of, tone = {}) => ({ say, bar: { rows: upTo(rows).map((r) => upTo(columns).map((c) => of(r, c))), tone } })
      yield draw('One bar of 2 by 3 squares lies on the table. Three people take turns, and person 1 begins.', () => 1)
      yield draw('Person 1 may break it between two columns, for example. Now two pieces lie there.', (r, c) => (c ? 1 : 2), { now: [[0, 0], [1, 0]] })
      yield draw('In one turn only one piece is broken. Person 2 takes the large one and breaks it between its rows.', (r, c) => (c ? (r ? 1 : 3) : 2), { now: [[0, 1], [0, 2]], pair: [[1, 1], [1, 2]] })
      yield draw('A break always follows a line to the other edge. Taking just a corner out is not allowed.', (r, c) => (c ? (r ? 1 : 3) : 2), { bad: [[1, 2]] })
      yield draw('In the end all pieces are single squares. Return who made the last break, here person 2.', (r, c) => 1 + r * columns + c, { good: upTo(rows).flatMap((r) => upTo(columns).map((c) => [r, c])) })
    },
  },
  hidden: [
    { name: 'One square and five people', in: { rows: 1, columns: 1, people: 5 }, breaks: 'Handing the sticker to somebody although nobody can break anything.', catches: ['Forgets the bar that is a single square'] },
    { name: 'A single break', in: { rows: 1, columns: 2, people: 5 }, breaks: 'Counting the squares instead of the breaks. There are two squares, but person 1 makes the only break.', catches: ['Counts the squares'] },
    { name: 'The last one in the circle', in: { rows: 1, columns: 4, people: 3 }, breaks: 'A remainder of 0 given back as it is. After 3 breaks by 3 people it means person 3, not nobody.', catches: ['Gives back the remainder as it is'] },
    { name: 'A square bar', in: { rows: 4, columns: 4, people: 4 }, breaks: 'Counting the lines of the bar. A line that runs through several pieces has to be broken in each of them.', catches: ['Counts the lines between the squares'] },
    { name: 'More people than breaks', in: { rows: 2, columns: 2, people: 1000 }, breaks: 'Counting lines once more. There are 2, but the second one needs two breaks, so person 3 makes the last one.', catches: ['Counts the lines between the squares', 'Counts the squares'] },
    { name: 'A large bar', size: 700, make: (r, n) => ({ rows: n, columns: n >> 1, people: 6 }), breaks: 'Counting the squares instead of the breaks, this time with nearly a quarter of a million of them.', catches: ['Counts the squares', 'Counts the lines between the squares'] },
    { name: 'A billion by a billion', size: 1000000000, make: (r, n) => ({ rows: n, columns: n, people: 1000 }), want: known, breaks: 'Making the breaks one after the other. No computer gets through a billion times a billion of them.', catches: ['break-it-up', 'Multiplies numbers that get too large'] },
    { name: 'Both sides odd and large', size: 999999999, make: (r, n) => ({ rows: n, columns: n - 2, people: 2 }), want: known, breaks: 'A product that JavaScript rounds, as it is larger than 9 quadrillion. Odd turns into even then, and the other person wins.', catches: ['break-it-up', 'Multiplies numbers that get too large'] },
    { name: 'A very long strip', size: 1000000000, make: (r, n) => ({ rows: 3, columns: n, people: 7 }), want: known, breaks: 'Making three billion breaks one by one, although their number is known before the first.', catches: ['break-it-up'] },
    { name: 'Large and uneven', size: 987654321, make: (r, n) => ({ rows: n, columns: n - 4, people: 997 }), want: known, breaks: 'The product again. It needs 60 binary digits, and numbers in JavaScript are exact only up to 53.', catches: ['break-it-up', 'Multiplies numbers that get too large'] },
  ],
  random: (r, n) => (n ? { rows: n, columns: r.int(1, 4), people: r.int(2, 1000) } : { rows: r.int(1, 4), columns: r.int(1, 4), people: r.int(2, 5) }),
  worst: (n) => ({ rows: 1, columns: n, people: 3 }),

  approaches: [
    {
      id: 'break-it-up',
      name: 'Break the bar to the end and count',
      time: 'O(r · c)', space: 'O(1)', growth: false,
      cost: 'One break after the other, r · c − 1 in all. A bar of 1,000 by 1,000 squares takes a million, and with sides of a billion it never ends.',
      idea: [
        'Play the game once. Take a piece, break a row off it, or a square if it is only one row high, and put both parts back. Count each break until nothing but single squares is left.',
        'Then let the people count off: break 1 belongs to person 1, and after the last person it starts again at 1.',
      ],
      right: 'Each break leaves smaller pieces, so the game does end, and it ends with single squares. This plays only one of many possible games. That one is enough follows from the second way: no order of breaking is shorter or longer than another.',
      use: 'With paper and pencil, to find out that every try takes the same number of breaks.',
      views: { bar: { type: 'grid', look: 'table', label: 'the bar: equal numbers are one piece' } },
      *steps({ rows, columns, people }) {
        const bar = upTo(rows).map(() => Array(columns).fill(1)), pieces = [[0, 0, rows, columns]]
        const cells = ([top, left, r, c]) => upTo(r).flatMap((y) => upTo(c).map((x) => [top + y, left + x]))
        const draw = (at, say, breaks, tone = {}) => ({ at, say, vars: { breaks }, bar: { rows: bar.map((row) => [...row]), tone } })
        let breaks = 0
        yield draw('begin', rows * columns === 1 ? 'The bar is a single square.' : `The whole bar is one piece, and nothing is broken yet. ${people} people sit around it.`, breaks)
        while (pieces.length) {
          const [top, left, r, c] = pieces.pop()
          if (r * c === 1) continue
          const off = r > 1 ? [top, left, 1, c] : [top, left, 1, 1], rest = r > 1 ? [top + 1, left, r - 1, c] : [top, left + 1, 1, c - 1]
          const person = (breaks % people) + 1
          breaks++
          for (const [y, x] of cells(off)) bar[y][x] = breaks + 1
          pieces.push(rest, off)
          yield draw(r > 1 ? 'row' : 'square', `Person ${person} breaks ${r > 1 ? 'a whole row' : c === 2 ? 'the last two squares of a strip' : 'one square'} ${r === 1 && c === 2 ? 'apart' : 'off'}. That is break ${breaks}, and ${breaks + 1} pieces lie there.`, breaks, { now: cells(off), pair: cells(rest) })
        }
        const winner = breaks ? ((breaks - 1) % people) + 1 : 0
        yield draw('end', breaks ? `Only single squares are left after ${count(breaks, 'break')}. Person ${winner} made the last one.` : 'Nobody can break anything. Return 0.', breaks, breaks ? { good: cells([0, 0, rows, columns]) } : {})
        return winner
      },
      code: {
        python: `
def last_breaker(rows, columns, people):
    pieces = [(rows, columns)]                       #@ begin
    breaks = 0                                       #@ begin
    while pieces:
        r, c = pieces.pop()
        if r > 1:
            pieces += [(r - 1, c), (1, c)]           #@ row
            breaks += 1                              #@ row
        elif c > 1:
            pieces += [(1, c - 1), (1, 1)]           #@ square
            breaks += 1                              #@ square
    if breaks == 0:                                  #@ end
        return 0
    return (breaks - 1) % people + 1                 #@ end
`,
        js: `
function lastBreaker(rows, columns, people) {
  const pieces = [[rows, columns]];                  //@ begin
  let breaks = 0;                                    //@ begin
  while (pieces.length) {
    const [r, c] = pieces.pop();
    if (r > 1) {
      pieces.push([r - 1, c], [1, c]);               //@ row
      breaks++;                                      //@ row
    } else if (c > 1) {
      pieces.push([1, c - 1], [1, 1]);               //@ square
      breaks++;                                      //@ square
    }
  }
  if (breaks === 0) return 0;                        //@ end
  return (breaks - 1) % people + 1;                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int lastBreaker(int rows, int columns, int people) {
    Deque<int[]> pieces = new ArrayDeque<>();
    pieces.push(new int[] {rows, columns});          //@ begin
    long breaks = 0;                                 //@ begin
    while (!pieces.isEmpty()) {
      int[] piece = pieces.pop();
      int r = piece[0], c = piece[1];
      if (r > 1) {
        pieces.push(new int[] {r - 1, c});           //@ row
        pieces.push(new int[] {1, c});               //@ row
        breaks++;                                    //@ row
      } else if (c > 1) {
        pieces.push(new int[] {1, c - 1});           //@ square
        pieces.push(new int[] {1, 1});               //@ square
        breaks++;                                    //@ square
      }
    }
    if (breaks == 0) return 0;                       //@ end
    return (int) ((breaks - 1) % people) + 1;        //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int lastBreaker(int rows, int columns, int people) {
  vector<pair<int, int>> pieces = {{rows, columns}}; //@ begin
  long long breaks = 0;                              //@ begin
  while (!pieces.empty()) {
    auto [r, c] = pieces.back();
    pieces.pop_back();
    if (r > 1) {
      pieces.push_back({r - 1, c});                  //@ row
      pieces.push_back({1, c});                      //@ row
      breaks++;                                      //@ row
    } else if (c > 1) {
      pieces.push_back({1, c - 1});                  //@ square
      pieces.push_back({1, 1});                      //@ square
      breaks++;                                      //@ square
    }
  }
  if (breaks == 0) return 0;                         //@ end
  return (breaks - 1) % people + 1;                  //@ end
}
`,
      },
    },
    {
      id: 'count-the-pieces',
      name: 'Count pieces instead of breaks',
      time: 'O(1)', space: 'O(1)',
      cost: 'One multiplication and one remainder, for a bar of two squares as for one with a billion rows.',
      idea: [
        'Look at the number of pieces on the table, not at their shapes. A break takes one piece away and puts two back, so there is exactly one more afterwards, whatever you break and wherever.',
        'At the start there is 1 piece, at the end there are rows · columns of them, all single squares. That takes one break less than there are squares, in every game.',
        'So nobody can play well or badly here. Let the people count off: the last break belongs to person (breaks − 1) mod people + 1.',
      ],
      right: 'The game cannot stop earlier, because a piece of two or more squares can still be broken. It cannot go on longer either, because single squares cannot. Between 1 piece and rows · columns pieces each break is one step of one, so their number is fixed before anybody has touched the bar.',
      use: 'Look for a number that each move changes in the same way. If there is one, the length of the game is known, and with it the winner.',
      views: { pieces: { type: 'row', label: 'pieces on the table', index: false }, who: { type: 'row', label: 'who made this number of pieces', index: false } },
      *steps({ rows, columns, people }) {
        const squares = rows * columns, breaks = squares - 1, persons = upTo(squares).map((i) => (i ? ((i - 1) % people) + 1 : '–'))
        const draw = (at, say, vars, shown, tone = {}) => ({ at, say, vars, pieces: { cells: upTo(squares).map((i) => i + 1), tone }, who: { cells: persons.map((p, i) => (i < shown ? p : '')), tone: shown > 1 ? tone : {} } })
        yield draw('breaks', `At the start 1 piece lies on the table, at the end there are ${rows} · ${columns} = ${squares}, all single squares.`, { breaks }, 1, squares > 1 ? { now: [0], good: [squares - 1] } : { good: [0] })
        if (breaks) {
          yield draw('breaks', 'A break takes one piece and puts two back. Whatever person 1 does, 2 pieces lie there afterwards.', { breaks }, 2, { now: [1], gone: [0] })
          if (breaks > 1) yield draw('breaks', `It goes on like this, always one more. So every game has ${squares} − 1 = ${breaks} breaks.`, { breaks }, 2, { pair: upTo(squares).slice(1) })
          yield draw('last', `The people take turns: ${breaks} divided by ${people} leaves ${breaks % people}, so the last break is made by person ${((breaks - 1) % people) + 1}.`, { breaks }, squares, { good: [squares - 1] })
        } else {
          yield draw('none', 'That makes 0 breaks. Nobody has a move, so return 0.', { breaks }, 1, { good: [0] })
        }
        return breaks ? ((breaks - 1) % people) + 1 : 0
      },
      code: {
        python: `
def last_breaker(rows, columns, people):
    breaks = rows * columns - 1                      #@ breaks
    if breaks == 0:
        return 0                                     #@ none
    return (breaks - 1) % people + 1                 #@ last
`,
        js: `
function lastBreaker(rows, columns, people) {
  const breaks = BigInt(rows) * BigInt(columns) - 1n;       //@ breaks
  if (breaks === 0n) return 0;                              //@ none
  return Number((breaks - 1n) % BigInt(people)) + 1;        //@ last
}
`,
        java: `
class Solution {
  static int lastBreaker(int rows, int columns, int people) {
    long breaks = (long) rows * columns - 1;         //@ breaks
    if (breaks == 0) return 0;                       //@ none
    return (int) ((breaks - 1) % people) + 1;        //@ last
  }
}
`,
        cpp: `
int lastBreaker(int rows, int columns, int people) {
  long long breaks = (long long)rows * columns - 1;  //@ breaks
  if (breaks == 0) return 0;                         //@ none
  return (breaks - 1) % people + 1;                  //@ last
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the lines between the squares',
      js: `
function lastBreaker(rows, columns, people) {
  const breaks = rows - 1 + columns - 1;
  return breaks === 0 ? 0 : (breaks - 1) % people + 1;
}
`,
    },
    {
      name: 'Counts the squares',
      js: `
function lastBreaker(rows, columns, people) {
  const squares = BigInt(rows) * BigInt(columns);
  return squares === 1n ? 0 : Number((squares - 1n) % BigInt(people)) + 1;
}
`,
    },
    {
      name: 'Gives back the remainder as it is',
      js: `
function lastBreaker(rows, columns, people) {
  const breaks = BigInt(rows) * BigInt(columns) - 1n;
  return Number(breaks % BigInt(people));
}
`,
    },
    {
      name: 'Forgets the bar that is a single square',
      js: `
function lastBreaker(rows, columns, people) {
  const breaks = BigInt(rows) * BigInt(columns) - 1n;
  return Number(breaks % BigInt(people)) || people;
}
`,
    },
    {
      name: 'Multiplies numbers that get too large',
      js: `
function lastBreaker(rows, columns, people) {
  const breaks = rows * columns - 1;
  return breaks === 0 ? 0 : (breaks - 1) % people + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the lines', text: 'A bar of 2 by 2 squares has one line each way, but the second line runs through both halves. Each half needs a break of its own, because only one piece may be broken at a time.', wrong: 'Counts the lines between the squares', shows: { rows: 2, columns: 2, people: 5 } },
    { title: 'Searching for the best break', text: 'Trying all breaks and looking ahead gives the right person. But a bar of 3 by 3 squares already allows 9,408 different games, and each of them has 8 breaks. Look first whether a move can change anything.' },
    { title: 'Turning a remainder of 0 into nobody', text: 'With 3 breaks and 3 people the remainder is 0, and person 3 makes the last break. Take 1 off before the division and add it afterwards, then the remainders run from 1 to `people`.', wrong: 'Gives back the remainder as it is', shows: { rows: 1, columns: 4, people: 3 } },
    { title: 'Letting the product grow too large', text: 'A billion times a billion has 19 digits. In Java and C++ it needs 64 bits, so widen one factor before you multiply. In JavaScript take BigInt, since plain numbers are rounded long before that.' },
  ],
  questions: [
    { q: 'Can clever breaking save a break?', a: 'No, as long as one piece is broken at a time. Each break makes exactly one more piece, so 24 squares always take 23 breaks, whether you take off rows first or halve the bar each time.' },
    { q: 'And if pieces may be laid on top of each other?', a: 'Then one break can split several pieces, and it pays to halve. A bar of 8 squares in a row needs 7 single breaks, but only 3 if all pieces are stacked before each one.' },
    { q: 'Who wins with two people?', a: 'Person 1, if the number of squares is even, because the number of breaks is odd then. The product is even as soon as one of the two sides is, so you can tell without multiplying.' },
    { q: 'What is a quantity like the number of pieces called?', a: 'Something that stays the same, or changes in the same way with each move, is called an invariant. In games and puzzles it is worth looking for one before any search.' },
  ],
  related: ['add-the-difference-of-two-numbers', 'eat-from-a-bar-of-chocolate', 'take-one-to-k-stones'],
}
