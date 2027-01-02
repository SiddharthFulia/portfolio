const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const cherries = (n) => (n === 1 ? '1 cherry' : `${n} cherries`)
const known = ({ left, right }) => (left === right ? [] : left > right ? [1, left - right] : [2, right - left])

export default {
  rank: 23003,
  title: 'Two piles',
  also: ['nim with two heaps', 'two heaps of stones', 'take from one of two piles', 'make both piles equal'],
  level: 'easy',
  parts: { games: 'nim' },
  tags: ['game theory', 'maths'],
  topics: [],
  about: 'Cherries lie in two bowls. In a turn you take as many as you like out of one of them. Which first move makes sure of the last cherry?',

  task: [
    'In one bowl lie `left` cherries, in another one `right` cherries. You and a friend take turns, and you begin. In a turn you choose one of the bowls and take at least one cherry out of it, or as many as you like, even all. Whoever takes the very last cherry wins.',
    'Your friend never makes a mistake. Return the first move with which you win all the same, as two numbers: the bowl, 1 for the left one or 2 for the right one, and how many cherries you take out of it. There is never more than one such move. If there is none, return an empty list.',
  ],
  call: {
    name: 'winningMove',
    takes: {
      left: { type: 'long', label: 'Cherries in the left bowl', min: 0, max: 1000000000000000, most: 8 },
      right: { type: 'long', label: 'Cherries in the right bowl', min: 0, max: 1000000000000000, most: 8 },
    },
    gives: 'long[]',
  },
  examples: [
    { in: { left: 7, right: 4 }, out: [1, 3], why: 'Take 3 cherries out of the left bowl, then 4 lie in each. Whatever your friend takes out of one bowl, you take out of the other.' },
    { in: { left: 2, right: 2 }, out: [], why: 'Take one cherry, and your friend takes one out of the other bowl. Take two, and your friend takes the other two. You lose both ways.' },
    { in: { left: 0, right: 5 }, out: [2, 5], why: 'Only one bowl has cherries. Take all of them.' },
  ],
  limits: [
    { is: '0 to 1,000,000,000,000,000 cherries in each bowl', so: 'A table of all pairs of numbers is out of the question here. And both bowls may be empty from the start.' },
  ],
  hints: [
    'Play with two bowls of one cherry each, then with two and two. Who wins, the one who begins or the other one?',
    'If both bowls hold the same number, your friend can always do with one bowl what you did with the other. Who runs out of cherries first?',
    'You would like to be the one who copies. What do you have to do with your first move for that?',
  ],
  asks: {
    views: { bowls: { type: 'row', bars: true, index: false, label: 'cherries in the left and the right bowl' } },
    *steps({ left, right }) {
      const draw = (say, cells = [left, right], tone = {}) => ({ say, bowls: { cells, tone } })
      yield draw('Seven cherries lie in the left bowl and four in the right one. You begin.')
      yield draw('In a turn you take out of one bowl only, but as many as you like. You could empty the left one.', [0, 4], { now: [0] })
      yield draw('Then your friend empties the right one and has the last cherry. That was no good move.', [0, 0], { bad: [1] })
      yield draw('Taking out of both bowls in the same turn is not allowed.', [5, 3], { bad: [0, 1] })
      yield draw('One first move wins against every answer: 3 cherries out of bowl 1. Return [1, 3].', [4, 4], { good: [0] })
    },
  },
  hidden: [
    { name: 'Two empty bowls', in: { left: 0, right: 0 }, breaks: 'Naming a move although there is nothing to take.', catches: ['Names a move for equal bowls too'] },
    { name: 'One cherry in each', in: { left: 1, right: 1 }, breaks: 'Believing that whoever begins can always win. You take one cherry, your friend takes the other.', catches: ['Names a move for equal bowls too'] },
    { name: 'Two next to eight', in: { left: 2, right: 8 }, breaks: 'Deciding by odd and even. The total is even here, and still there is a winning move.', catches: ['Takes one cherry when the total is odd'] },
    { name: 'One cherry more', in: { left: 5, right: 6 }, breaks: 'Emptying the larger bowl. That leaves the other one to your friend, who empties it and wins.', catches: ['Empties the larger bowl'] },
    { name: 'The right bowl is empty', in: { left: 6, right: 0 }, breaks: 'Taking half of the difference, as if the cherries went over into the other bowl. Three would be left to your friend.', catches: ['Takes half of the difference'] },
    { name: 'The right one is larger', in: { left: 3, right: 7 }, breaks: 'Naming the left bowl. It holds only three cherries, and four have to go.', catches: ['Names the wrong bowl'] },
    { name: 'A table that still fits', size: 700, make: (r, n) => ({ left: n - 9, right: n }), breaks: 'Taking half of the difference once more. The bowls are not equal after that.', catches: ['Takes half of the difference', 'Empties the larger bowl'] },
    { name: 'A huge bowl and a single cherry', size: 1000000000000000, make: (r, n) => ({ left: n, right: 1 }), want: known, breaks: 'Going through all numbers up to the larger one. This takes days, and no table has that much room.', catches: ['mark-every-pair'] },
    { name: 'Two huge bowls, equal', size: 1000000000000000, make: (r, n) => ({ left: n, right: n }), want: known, breaks: 'A table of all pairs, only to find out that every first move loses.', catches: ['mark-every-pair', 'Names a move for equal bowls too'] },
    { name: 'Two huge bowls, nearly equal', size: 1000000000000000, make: (r, n) => ({ left: n - 2, right: n }), want: known, breaks: 'Deciding by odd and even, far away from small numbers. Two cherries have to go.', catches: ['mark-every-pair', 'Takes one cherry when the total is odd'] },
  ],
  random: (r, n = 8) => { const left = r.int(0, n); return { left, right: r.chance(0.2) ? left : r.int(0, n) } },
  worst: (n) => ({ left: n, right: n }),

  approaches: [
    {
      id: 'mark-every-pair',
      name: 'Mark every pair of numbers as won or lost',
      time: 'O(a · b)', space: 'O(a · b)', growth: false,
      cost: 'The table has (a + 1) · (b + 1) places for bowls with a and b cherries. Two bowls of 1,000 make a million, bowls of a million are too many.',
      idea: [
        'Make a table with a row for each number in the left bowl and a column for each number in the right one. A pair is **lost** if the one who has to move cannot win from there. Two empty bowls are lost, because your friend has just taken the last cherry.',
        'Go through the table from small to large. A pair without a mark is lost: no move from it leads to a lost one. From every larger pair in the same row or column one move leads there, so all of these are won.',
        'As soon as a lost pair stands in the row or the column of your bowls, you know your move: go there.',
      ],
      right: 'A pair gets the mark won exactly if one move leads from it to a lost pair. When its turn comes, every pair it can move to has been looked at, because those hold fewer cherries. So a pair that has no mark by then only leads to won pairs, and whoever moves there hands the win to the other one.',
      use: 'To find the rule. Once the table of a small game is drawn, the pattern is there to be seen.',
      views: { table: { type: 'grid', look: 'table', label: 'L is lost, w is won for the one to move' } },
      *steps({ left, right }) {
        const marks = upTo(left + 1).map(() => Array(right + 1).fill('')), heads = { top: upTo(right + 1).map(String), left: upTo(left + 1).map(String) }, lost = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: at === 'begin' ? { left, right } : {}, table: { rows: marks.map((row) => [...row]), ...heads, tone } })
        yield draw('begin', `The row says how many cherries lie in the left bowl, the column how many in the right one. We want the pair ${left}, ${right}.`, { now: [[left, right]] })
        for (let i = 0; i <= left; i++) for (let j = 0; j <= right; j++) {
          if (marks[i][j]) continue
          marks[i][j] = 'L'
          const fresh = []
          for (let k = i + 1; k <= left; k++) { if (!marks[k][j]) fresh.push([k, j]); marks[k][j] = 'w' }
          for (let k = j + 1; k <= right; k++) { if (!marks[i][k]) fresh.push([i, k]); marks[i][k] = 'w' }
          yield draw('lost', i + j < 1 ? `Two empty bowls are lost: the last cherry is gone.${fresh.length ? ' One move leads there if only one bowl holds cherries, so those pairs are won.' : ''}` : i + j < 3 ? `${i}, ${j} has no mark. All its moves lead to won pairs, so it is lost.${fresh.length ? ' To its right and below one move leads there: won.' : ''}` : `The next pair without a mark is ${i}, ${j}. It is lost too${fresh.length ? ', and the rest of its row and column is won' : ''}.${i === Math.min(left, right) ? ' All lost pairs lie on one slanting line.' : ''}`, { bad: [[i, j]], good: fresh, kept: lost.map((x) => [...x]) })
          lost.push([i, j])
          if (j === right && i < left) {
            yield draw('leftBowl', `${i}, ${j} is lost and lies above ${left}, ${right}. So take ${cherries(left - i)} out of bowl 1, and your friend stands there.`, { bad: [[i, j]], now: [[left, right]], kept: lost.slice(0, -1) })
            return [1, left - i]
          }
          if (i === left && j < right) {
            yield draw('rightBowl', `${i}, ${j} is lost and lies in the row of ${left}, ${right}. So take ${cherries(right - j)} out of bowl 2, and your friend stands there.`, { bad: [[i, j]], now: [[left, right]], kept: lost.slice(0, -1) })
            return [2, right - j]
          }
        }
        yield draw('none', `${left}, ${right} itself is lost. No first move wins, so return an empty list.`, { bad: [[left, right]], kept: lost.slice(0, -1) })
        return []
      },
      code: {
        python: `
def winning_move(left, right):
    won = [[False] * (right + 1) for _ in range(left + 1)]   #@ begin
    for i in range(left + 1):
        for j in range(right + 1):
            if won[i][j]:
                continue
            for k in range(i + 1, left + 1):         #@ lost
                won[k][j] = True
            for k in range(j + 1, right + 1):        #@ lost
                won[i][k] = True
            if j == right and i < left:
                return [1, left - i]                 #@ leftBowl
            if i == left and j < right:
                return [2, right - j]                #@ rightBowl
    return []                                        #@ none
`,
        js: `
function winningMove(left, right) {
  const won = Array.from({ length: left + 1 }, () => Array(right + 1).fill(false));   //@ begin
  for (let i = 0; i <= left; i++) {
    for (let j = 0; j <= right; j++) {
      if (won[i][j]) continue;
      for (let k = i + 1; k <= left; k++) won[k][j] = true;     //@ lost
      for (let k = j + 1; k <= right; k++) won[i][k] = true;    //@ lost
      if (j === right && i < left) return [1, left - i];        //@ leftBowl
      if (i === left && j < right) return [2, right - j];       //@ rightBowl
    }
  }
  return [];                                                    //@ none
}
`,
        java: `
class Solution {
  static long[] winningMove(long left, long right) {
    int a = (int) left, b = (int) right;
    boolean[][] won = new boolean[a + 1][b + 1];                //@ begin
    for (int i = 0; i <= a; i++) {
      for (int j = 0; j <= b; j++) {
        if (won[i][j]) continue;
        for (int k = i + 1; k <= a; k++) won[k][j] = true;      //@ lost
        for (int k = j + 1; k <= b; k++) won[i][k] = true;      //@ lost
        if (j == b && i < a) return new long[] {1, a - i};      //@ leftBowl
        if (i == a && j < b) return new long[] {2, b - j};      //@ rightBowl
      }
    }
    return new long[0];                                         //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> winningMove(long long left, long long right) {
  vector<vector<bool>> won(left + 1, vector<bool>(right + 1));  //@ begin
  for (long long i = 0; i <= left; i++) {
    for (long long j = 0; j <= right; j++) {
      if (won[i][j]) continue;
      for (long long k = i + 1; k <= left; k++) won[k][j] = true;    //@ lost
      for (long long k = j + 1; k <= right; k++) won[i][k] = true;   //@ lost
      if (j == right && i < left) return {1, left - i};         //@ leftBowl
      if (i == left && j < right) return {2, right - j};        //@ rightBowl
    }
  }
  return {};                                                    //@ none
}
`,
      },
    },
    {
      id: 'make-them-equal',
      name: 'Make both bowls equal',
      time: 'O(1)', space: 'O(1)',
      cost: 'One comparison and one subtraction, however many cherries there are.',
      idea: [
        'In the table the lost pairs stand on the diagonal: 0 and 0, 1 and 1, 2 and 2. So equal bowls are bad for the one who has to move.',
        'If the bowls differ, take the difference out of the fuller one. Now your friend faces equal bowls. From then on take as many out of the one bowl as your friend took out of the other.',
        'If they are equal at the start, your friend does the same with you, and there is no winning move.',
      ],
      right: 'After your move both bowls hold the same number. Your friend has to change one of them, so they differ, and you can always make them equal again. Your friend therefore never takes the last cherry: that would leave 0 and 0, which are equal, and only you leave equal bowls. Any other first move leaves different bowls, and then it is your friend who makes them equal.',
      use: 'For every game that falls into two equal halves. With three and more piles equal is no longer enough, see the next question of this part.',
      views: { bowls: { type: 'row', bars: true, index: false, label: 'cherries in the left and the right bowl' } },
      *steps({ left, right }) {
        const draw = (at, say, cells, tone = {}) => ({ at, say, vars: {}, bowls: { cells: [...cells], tone } }), now = [left, right]
        yield draw('same', `Compare the bowls: ${left} and ${right}. ${left === right ? 'They are equal, and it is your turn.' : 'They differ, so you can make them equal.'}`, now, left === right ? { bad: [0, 1] } : { now: [left > right ? 0 : 1] })
        if (left === right) {
          yield draw('same', left ? 'Whatever you take out of one bowl, your friend takes out of the other. No first move wins, return an empty list.' : 'Nothing is there to take. Return an empty list.', now, { bad: [0, 1] })
          return []
        }
        const bowl = left > right ? 0 : 1, take = Math.abs(left - right)
        now[bowl] -= take
        yield draw(bowl ? 'rightBowl' : 'leftBowl', `Take the difference, ${cherries(take)}, out of bowl ${bowl + 1}. ${now[0] ? `Now ${now[0]} ${now[0] === 1 ? 'lies' : 'lie'} in each.` : 'Both bowls are empty, and you have won.'}`, now, { good: [bowl] })
        // A friend who takes a bit more than half, now here and now there
        for (let side = 0; now[0]; side = 1 - side) {
          const some = Math.floor(now[0] / 2) + (now[0] > 2 ? 1 : 0) || 1
          now[side] -= some
          yield draw([], `Say your friend takes ${some} out of bowl ${side + 1}. The bowls differ again.`, now, { now: [side] })
          now[1 - side] -= some
          yield draw([], now[0] ? `You take ${some} out of bowl ${2 - side}. Equal again, with ${now[0]} in each.` : `You take ${some} out of bowl ${2 - side}. That includes the last cherry.`, now, { good: [1 - side] })
        }
        return [bowl + 1, take]
      },
      code: {
        python: `
def winning_move(left, right):
    if left == right:                                #@ same
        return []
    if left > right:
        return [1, left - right]                     #@ leftBowl
    return [2, right - left]                         #@ rightBowl
`,
        js: `
function winningMove(left, right) {
  if (left === right) return [];                     //@ same
  if (left > right) return [1, left - right];        //@ leftBowl
  return [2, right - left];                          //@ rightBowl
}
`,
        java: `
class Solution {
  static long[] winningMove(long left, long right) {
    if (left == right) return new long[0];                     //@ same
    if (left > right) return new long[] {1, left - right};     //@ leftBowl
    return new long[] {2, right - left};                       //@ rightBowl
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> winningMove(long long left, long long right) {
  if (left == right) return {};                      //@ same
  if (left > right) return {1, left - right};        //@ leftBowl
  return {2, right - left};                          //@ rightBowl
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Empties the larger bowl',
      js: `
function winningMove(left, right) {
  if (left === right) return [];
  return left > right ? [1, left] : [2, right];
}
`,
    },
    {
      name: 'Names a move for equal bowls too',
      js: `
function winningMove(left, right) {
  return left >= right ? [1, left - right || 1] : [2, right - left];
}
`,
    },
    {
      name: 'Takes one cherry when the total is odd',
      js: `
function winningMove(left, right) {
  if ((left + right) % 2 === 0) return [];
  return left > right ? [1, 1] : [2, 1];
}
`,
    },
    {
      name: 'Takes half of the difference',
      js: `
function winningMove(left, right) {
  if (left === right) return [];
  return left > right ? [1, Math.ceil((left - right) / 2)] : [2, Math.ceil((right - left) / 2)];
}
`,
    },
    {
      name: 'Names the wrong bowl',
      js: `
function winningMove(left, right) {
  if (left === right) return [];
  return [1, Math.abs(left - right)];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking as much as possible', text: 'An empty bowl is a present for your friend: now there is only one bowl, and it can be emptied in one move. What you leave behind counts, not what you take.', wrong: 'Empties the larger bowl', shows: { left: 5, right: 6 } },
    { title: 'Looking at odd and even', text: 'With one cherry per turn the total would decide. Here anybody may take any number, so 2 and 8 can be won although the total is even. Only the difference matters.', wrong: 'Takes one cherry when the total is odd', shows: { left: 2, right: 8 } },
    { title: 'Always naming a move', text: 'With equal bowls every move makes them different, and your friend makes them equal again. Then the honest answer is that no move wins.', wrong: 'Names a move for equal bowls too', shows: { left: 1, right: 1 } },
    { title: 'Moving cherries across', text: 'What you take is gone, it does not go over into the other bowl. So the whole difference has to come out, not half of it.', wrong: 'Takes half of the difference', shows: { left: 6, right: 0 } },
  ],
  questions: [
    { q: 'What do I do if the bowls are equal and it is my turn?', a: 'Against somebody who knows the trick you lose. Against anybody else take a single cherry: the game stays long, and the other one has many chances to go wrong.' },
    { q: 'What changes with three bowls?', a: 'If two of the three are equal, empty the third one and copy from then on. If all three differ, making two of them equal does not help, and you need the sum in base two without carrying, the XOR of the numbers.' },
    { q: 'Is the difference the same as that XOR?', a: 'No, but both are 0 for the same pairs, namely for equal numbers. That is why two piles can do without it.' },
    { q: 'What if the last cherry loses?', a: 'Make the bowls equal as long as two or more cherries stay in each. As soon as one bowl holds only one cherry or none, leave a single cherry in all. Your friend has to take that one.' },
    { q: 'May I also take the same number out of both bowls?', a: 'Not here. With that extra move equal bowls are won at once, and the lost pairs lie along two slanted lines that have to do with the golden ratio. That is a game of its own.' },
  ],
  related: ['piles-of-stones', 'two-piles-one-or-both-equally', 'copy-your-opponent', 'take-one-to-k-stones'],
}
