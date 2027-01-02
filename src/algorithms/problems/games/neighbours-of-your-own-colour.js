const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const NAME = { R: 'Red', B: 'Blue' }
const colour = (ball) => NAME[ball].toLowerCase()
const other = (ball) => (ball === 'R' ? 'B' : 'R')
const moves = (n) => (n === 1 ? '1 move' : `${n} moves`)
const ROW = { type: 'row', label: 'the gutter', index: false }
const allowed = (row, i) => i > 0 && i < row.length - 1 && row[i - 1] === row[i] && row[i + 1] === row[i]
// Stretches of one colour whose lengths are rolled one by one
const striped = (r, n, most) => { let row = '', ball = r.pick(['R', 'B']); while (row.length < n) { row += ball.repeat(Math.min(n - row.length, r.int(1, most))); ball = other(ball) } return row }

export default {
  rank: 23022,
  title: 'Neighbours of your own colour',
  also: ['remove coloured pieces', 'take a ball if both neighbours have the same colour', 'game with independent moves', 'red and blue balls in a row'],
  level: 'medium',
  sections: ['strings'],
  parts: { games: 'first-moves' },
  tags: ['game theory', 'counting', 'simulation'],
  topics: [],
  about: 'A red ball may only go if it lies between two red ones, a blue one if it lies between two blue ones. Who runs out of moves first?',

  task: [
    'Red and blue balls lie side by side in a sloping gutter. The text `row` names them from left to right, `R` for a red ball and `B` for a blue one. Two players take turns, Red and Blue, and Red begins.',
    'In a turn Red takes out one red ball whose left **and** right neighbour are red at that moment. Blue does the same with blue balls. A ball at an end of the row has only one neighbour and can never be taken. After each move the balls roll together, so there is no gap.',
    'Whoever has to move and cannot has lost. Both play as well as they can. Return true if Red wins, otherwise false.',
  ],
  call: {
    name: 'redWins',
    takes: { row: { type: 'string', label: 'Balls in the gutter', letters: 'RB', lettersSay: 'only R and B', least: 1, upTo: 200000, most: 12 } },
    gives: 'bool',
  },
  examples: [
    { in: { row: 'RRRRBBBRBB' }, out: true, why: 'Red can take a ball out of the first four, and then another one. Blue can take one out of three. So Red, Blue and Red move, and then Blue is stuck.' },
    { in: { row: 'BBBBRRRR' }, out: false, why: 'Each of them has two moves. After four moves it is Red’s turn again, and Red is the first one without a move.' },
    { in: { row: 'BRRBR' }, out: false, why: 'No red ball lies between two red ones, so Red cannot even make the first move.' },
  ],
  limits: [
    { is: '1 to 200,000 balls', so: 'There can be about as many moves. Whoever looks through the whole row for each of them needs over 10 billion looks.' },
    { is: 'Only the letters R and B', met: ({ row }) => row.includes('R') && row.includes('B'), so: 'Every ball belongs to one of the two players.' },
  ],
  hints: [
    'Play with a stretch of five red balls between blue ones. How many moves does it give, and how long is it at the end?',
    'Can a move of Red open a new move for Blue, or take one away from him? Try to find a row where it does.',
    'If you know how many moves each of them has from the start, who is the first one without any?',
  ],
  asks: {
    views: { row: ROW },
    *steps({ row }) {
      const draw = (say, cells, tone = {}) => ({ say, row: { cells, tone } })
      yield draw('Ten balls in a gutter. Red begins and may only take red balls.', row)
      yield draw('The second and the third ball lie between two red ones. Red may take one of them.', row, { good: [1, 2], pair: [0, 3] })
      yield draw('Not allowed: the first ball has no left neighbour, and the fourth one has a blue ball on its right.', row, { bad: [0, 3] })
      yield draw('Red has taken one, and the row has closed. Now Blue may take the middle one of the three blue balls.', row.slice(1), { good: [4], pair: [3, 5] })
      yield draw('Then Red takes one more, and Blue finds no blue ball between two blue ones. Blue has lost, so return true.', 'RRBBRBB', { bad: [2, 3, 5, 6] })
    },
  },
  hidden: [
    { name: 'A single ball', in: { row: 'R' }, breaks: 'Code that looks at both neighbours of every ball. Here there is none, and Red has lost at once.' },
    { name: 'More red than blue', in: { row: 'RRBRRBRRB' }, breaks: 'Counting the balls of each colour. Six of the nine are red, and none of them lies between two red ones.', catches: ['Counts the balls of each colour'] },
    { name: 'A tie', in: { row: 'RRRBBB' }, breaks: 'Giving a tie to Red. After one move each it is Red who has to move again.', catches: ['Gives a tie to Red'] },
    { name: 'Long red stretches at the ends', in: { row: 'RRRBBBBRR' }, breaks: 'Taking balls from the ends of the row as well. The outermost balls have only one neighbour and stay.', catches: ['Takes balls at the ends too'] },
    { name: 'One long stretch against two short ones', in: { row: 'BBBRRRRRRBBB' }, breaks: 'Counting stretches. Blue has two and Red only one, but this one gives four moves.', catches: ['Counts a long stretch as one move', 'Takes three balls for each move'] },
    { name: 'Many small ones', in: { row: 'BBBBRRRBRRRBRRR' }, breaks: 'Comparing only the longest stretches. Three times one move is more than two.', catches: ['Compares only the longest stretches'] },
    { name: 'One stretch against two', in: { row: 'RRRRBBBRBBB' }, breaks: 'Comparing only the longest stretches. Red has the longest one, but Blue has as many moves in two shorter ones.', catches: ['Compares only the longest stretches'] },
    { name: 'Six against three', in: { row: 'BRRRRRRBBB' }, breaks: 'Calling it a tie because each has one long stretch. Four moves against one is no tie.', catches: ['Counts a long stretch as one move'] },
    { name: 'Five in a row', in: { row: 'RRRRRBBBB' }, breaks: 'Taking away three balls at once. Of five red balls three can go one after the other, not one.', catches: ['Takes three balls for each move'] },
    { name: 'Most balls, two colours in turn', size: 200000, make: (r, n) => ({ row: 'RB'.repeat(n).slice(0, n) }), want: () => false, breaks: 'Believing that somebody can always move in such a long row. Nobody ever can here.' },
    { name: 'Most balls, and a late start', size: 200000, make: (r, n) => { const q = n >> 2, first = 'RB'.repeat(n).slice(0, n - 2 * q - 1); return { row: `${first}${'R'.repeat(q + 1)}${'B'.repeat(q)}` } }, breaks: 'Playing it ball by ball and looking for the next one from the front each time. The first half has nothing to take.', catches: ['play-it-out', 'Counts a long stretch as one move'] },
    { name: 'Most balls, thousands of threes', size: 200000, make: (r, n) => { const long = n >> 3; return { row: `${'B'.repeat(long)}${'RRRB'.repeat(n).slice(0, n - long)}` } }, want: () => true, breaks: 'Looking for the longest stretch. Blue has one of 25,000 balls, and Red has over 40,000 short ones.', catches: ['Compares only the longest stretches'], near: ['play-it-out'] },
    { name: 'Most balls, by chance', size: 200000, make: 'random', breaks: 'A count that is off by one in some of many stretches.', near: ['play-it-out'] },
  ],
  random: (r, n = r.int(1, 12)) => ({ row: striped(r, n, n > 12 ? 40 : 5) }),
  worst: (n) => { const q = n >> 2; return { row: `${'RB'.repeat(n).slice(0, n - 2 * q)}${'R'.repeat(q)}${'B'.repeat(q)}` } },

  approaches: [
    {
      id: 'play-it-out',
      name: 'Play it out, ball by ball',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each move looks for a ball from the front and closes the row, which takes up to n steps. With 200,000 balls there can be nearly as many moves.',
      idea: [
        'Do what the players do. Look for the first ball of the right colour between two of the same colour, take it out and close the row. Then it is the turn of the other one.',
        'If somebody finds none, the game is over. Which of the allowed balls is taken makes no difference, so the first one will do.',
      ],
      right: 'A move takes one ball out of a stretch of at least three balls of one colour. It does not matter which one: the stretch is one ball shorter afterwards, and the row looks the same. So the only choice is the stretch, and no choice touches the moves in the others. Every game therefore ends in the same way as the one that is played here.',
      use: 'To see the game once with your own eyes, and to check the quick way on short rows.',
      views: { row: ROW },
      *steps({ row }) {
        let left = row, turn = 'R', round = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { turn }, row: { cells: left, tone } })
        yield draw('begin', `${row.length === 1 ? '1 ball lies' : `${row.length} balls lie`} in the gutter. Red begins.`)
        for (;;) {
          const i = upTo(left.length).find((k) => left[k] === turn && allowed(left, k)) ?? -1
          if (i < 0) {
            yield draw(['find', 'end'], `${NAME[turn]} finds no ${colour(turn)} ball between two ${colour(turn)} ones and has lost. ${NAME[other(turn)]} wins.`, { bad: upTo(left.length).filter((k) => left[k] === turn) })
            return turn === 'B'
          }
          yield draw('find', round++ ? `${NAME[turn]} takes ball ${i + 1} of the ${left.length} that are left. Both neighbours are ${colour(turn)}.` : `Ball ${i + 1} is the first red one between two red ones. Red takes it out.`, { good: [i], pair: [i - 1, i + 1] })
          left = left.slice(0, i) + left.slice(i + 1)
          turn = other(turn)
          yield draw('take', `The row closes, and ${left.length} balls are left. Now it is the turn of ${NAME[turn]}.`)
        }
      },
      code: {
        python: `
def red_wins(row):
    balls = list(row)                                #@ begin
    turn = "R"                                       #@ begin
    while True:
        place = -1                                   #@ find
        for i in range(1, len(balls) - 1):           #@ find
            if balls[i - 1] == balls[i] == balls[i + 1] == turn:   #@ find
                place = i                            #@ find
                break                                #@ find
        if place < 0:                                #@ find
            return turn == "B"                       #@ end
        del balls[place]                             #@ take
        turn = "B" if turn == "R" else "R"           #@ take
`,
        js: `
function redWins(row) {
  const balls = [...row];                            //@ begin
  let turn = 'R';                                    //@ begin
  while (true) {
    let place = -1;                                  //@ find
    for (let i = 1; i < balls.length - 1 && place < 0; i++) {   //@ find
      if (balls[i] === turn && balls[i - 1] === turn && balls[i + 1] === turn) place = i;   //@ find
    }
    if (place < 0) return turn === 'B';              //@ find end
    for (let i = place; i < balls.length - 1; i++) balls[i] = balls[i + 1];   //@ take
    balls.pop();                                     //@ take
    turn = turn === 'R' ? 'B' : 'R';                 //@ take
  }
}
`,
        java: `
class Solution {
  static boolean redWins(String row) {
    StringBuilder balls = new StringBuilder(row);    //@ begin
    char turn = 'R';                                 //@ begin
    while (true) {
      int place = -1;                                //@ find
      for (int i = 1; i < balls.length() - 1 && place < 0; i++) {   //@ find
        if (balls.charAt(i) == turn && balls.charAt(i - 1) == turn   //@ find
            && balls.charAt(i + 1) == turn) place = i;   //@ find
      }
      if (place < 0) return turn == 'B';             //@ find end
      balls.deleteCharAt(place);                     //@ take
      turn = turn == 'R' ? 'B' : 'R';                //@ take
    }
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool redWins(const string& row) {
  string balls = row;                                //@ begin
  char turn = 'R';                                   //@ begin
  while (true) {
    int place = -1;                                  //@ find
    for (int i = 1; i + 1 < (int)balls.size() && place < 0; i++) {   //@ find
      if (balls[i] == turn && balls[i - 1] == turn && balls[i + 1] == turn) place = i;   //@ find
    }
    if (place < 0) return turn == 'B';               //@ find end
    balls.erase(place, 1);                           //@ take
    turn = turn == 'R' ? 'B' : 'R';                  //@ take
  }
}
`,
      },
    },
    {
      id: 'count-both-supplies',
      name: 'Count the moves of each player',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk along the row with two comparisons for each ball. The row itself is never changed.',
      idea: [
        'Look at a stretch of five red balls. Three times Red can take one out, then two are left and that is the end. A stretch of L balls gives L − 2 moves.',
        'The last two balls of a stretch always stay. So two blue stretches with red ones between them never roll together, and Red cannot open or spoil a move of Blue. Nor can Blue do that to Red.',
        'So everybody has a supply of moves that only shrinks by the own moves. Count both supplies. Red spends first, so Red needs at least one more than Blue.',
      ],
      right: 'In a stretch of L balls the balls with two neighbours of the same colour are all but the first and the last: L − 2. That is also the number of moves the stretch gives, as each move makes it one shorter, down to two. No move changes a stretch of the other colour. So the game is over when the one to move has used up the own supply. With equal supplies that is Red, otherwise the one with fewer moves.',
      use: 'Whenever the moves of two players have nothing to do with each other. Then a game is a race between two numbers.',
      views: { row: ROW },
      *steps({ row }) {
        let red = 0, blue = 0
        const found = { R: [], B: [] }
        const draw = (at, say, tone = {}, cells = row) => ({ at, say, vars: { red, blue }, row: { cells, tone } })
        yield draw('begin', 'Nobody takes a ball this time. Count what each of them could take.')
        for (let i = 1; i < row.length - 1; i++) {
          const ball = row[i], kept = [...found.R, ...found.B]
          if (allowed(row, i)) {
            if (ball === 'R') red++; else blue++
            found[ball].push(i)
            yield draw(['look', ball === 'R' ? 'red' : 'blue'], `Ball ${i + 1} is ${colour(ball)}, and so are both neighbours. That is ${moves(ball === 'R' ? red : blue)} for ${NAME[ball]}.`, { kept, good: [i], pair: [i - 1, i + 1] })
            continue
          }
          const from = i
          while (i + 1 < row.length - 1 && !allowed(row, i + 1)) i++
          yield draw('look', from === i ? `Ball ${i + 1} has a neighbour of the other colour. It can never be taken.` : `Balls ${from + 1} ${i === from + 1 ? 'and' : 'to'} ${i + 1} each have a neighbour of the other colour. ${i === from + 1 ? 'Neither' : 'None of them'} can ever be taken.`, { kept, bad: upTo(i - from + 1).map((k) => k + from) })
        }
        const first = [...found.R, ...found.B].sort((a, b) => a - b)[0]
        if (first !== undefined) {
          const from = first - 1
          let to = from
          while (row[to + 1] === row[from]) to++
          const rest = row.slice(0, from) + row.slice(to - 1)
          yield draw([], `Play a stretch down as far as it goes, here the ${to - from + 1} ${colour(row[from])} balls: two of them stay. So the stretches beside it never meet, and nobody else is touched.`, { kept: [from, from + 1] }, rest)
        }
        yield draw('end', red > blue ? `Red has ${moves(red)}, Blue has ${blue}. Blue runs out first, so return true.` : red === blue ? `Both have ${moves(red)}. Red begins, so Red is the first one without a move: return false.` : `Red has ${moves(red)}, Blue has ${blue}. Red runs out first, so return false.`, { good: found.R, pair: found.B })
        return red > blue
      },
      code: {
        python: `
def red_wins(row):
    red = blue = 0                                   #@ begin
    for i in range(1, len(row) - 1):
        if row[i - 1] == row[i] == row[i + 1]:       #@ look
            if row[i] == "R":                        #@ red blue
                red += 1                             #@ red
            else:
                blue += 1                            #@ blue
    return red > blue                                #@ end
`,
        js: `
function redWins(row) {
  let red = 0, blue = 0;                             //@ begin
  for (let i = 1; i < row.length - 1; i++) {
    if (row[i] === row[i - 1] && row[i] === row[i + 1]) {   //@ look
      if (row[i] === 'R') red++;                     //@ red
      else blue++;                                   //@ blue
    }
  }
  return red > blue;                                 //@ end
}
`,
        java: `
class Solution {
  static boolean redWins(String row) {
    int red = 0, blue = 0;                           //@ begin
    for (int i = 1; i < row.length() - 1; i++) {
      char ball = row.charAt(i);                     //@ look
      if (ball == row.charAt(i - 1) && ball == row.charAt(i + 1)) {   //@ look
        if (ball == 'R') red++;                      //@ red
        else blue++;                                 //@ blue
      }
    }
    return red > blue;                               //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool redWins(const string& row) {
  int red = 0, blue = 0;                             //@ begin
  for (int i = 1; i + 1 < (int)row.size(); i++) {
    if (row[i] == row[i - 1] && row[i] == row[i + 1]) {   //@ look
      if (row[i] == 'R') red++;                      //@ red
      else blue++;                                   //@ blue
    }
  }
  return red > blue;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the balls of each colour',
      js: `
function redWins(row) {
  let red = 0;
  for (const ball of row) if (ball === 'R') red++;
  return red > row.length - red;
}
`,
    },
    {
      name: 'Gives a tie to Red',
      js: `
function redWins(row) {
  let red = 0, blue = 0;
  for (let i = 1; i < row.length - 1; i++) {
    if (row[i] !== row[i - 1] || row[i] !== row[i + 1]) continue;
    if (row[i] === 'R') red++; else blue++;
  }
  return red >= blue;
}
`,
    },
    {
      name: 'Counts a long stretch as one move',
      js: `
function redWins(row) {
  const count = { R: 0, B: 0 };
  for (let i = 0, j = 0; i < row.length; i = j) {
    while (j < row.length && row[j] === row[i]) j++;
    if (j - i >= 3) count[row[i]]++;
  }
  return count.R > count.B;
}
`,
    },
    {
      name: 'Takes three balls for each move',
      js: `
function redWins(row) {
  const count = { R: 0, B: 0 };
  for (let i = 0, j = 0; i < row.length; i = j) {
    while (j < row.length && row[j] === row[i]) j++;
    count[row[i]] += Math.floor((j - i) / 3);
  }
  return count.R > count.B;
}
`,
    },
    {
      name: 'Takes balls at the ends too',
      js: `
function redWins(row) {
  let red = 0, blue = 0;
  for (let i = 0; i < row.length; i++) {
    const left = i === 0 || row[i - 1] === row[i];
    const right = i === row.length - 1 || row[i + 1] === row[i];
    if (!left || !right) continue;
    if (row[i] === 'R') red++; else blue++;
  }
  return red > blue;
}
`,
    },
    {
      name: 'Compares only the longest stretches',
      js: `
function redWins(row) {
  const longest = { R: 2, B: 2 };
  for (let i = 0, j = 0; i < row.length; i = j) {
    while (j < row.length && row[j] === row[i]) j++;
    longest[row[i]] = Math.max(longest[row[i]], j - i);
  }
  return longest.R > longest.B;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting colours', text: 'Many red balls are of no use if they lie alone or in twos. What counts is how many have a red ball on both sides.', wrong: 'Counts the balls of each colour', shows: { row: 'RRBRRBRRB' } },
    { title: 'Forgetting who begins', text: 'If both have the same number of moves, they use them up in turns, and then Red has to move again. A tie is lost for the one who begins.', wrong: 'Gives a tie to Red', shows: { row: 'RRRBBB' } },
    { title: 'Counting a stretch only once', text: 'After a move the row closes, and the next ball of the same stretch may lie between two equal ones again. Six balls give four moves, not one.', wrong: 'Counts a long stretch as one move', shows: { row: 'BBBRRRRRRBBB' } },
    { title: 'Taking the outermost ball', text: 'A ball at the end of the row has one neighbour. The rule asks for two, so the first and the last ball never leave the gutter.', wrong: 'Takes balls at the ends too', shows: { row: 'RRRBBBBRR' } },
  ],
  questions: [
    { q: 'Why does it not matter how they play?', a: 'Because no move ever helps or harms anybody else. Each player has a fixed number of moves from the start, and every move uses up exactly one of them.' },
    { q: 'What if a player could also take the last two balls?', a: 'Then stretches could vanish, and the ones beside them would roll together into a longer one. Red would suddenly give Blue new moves, and the game would need a real search.' },
    { q: 'By how much does the winner win?', a: 'Red wins with as many spare moves as the difference of the two numbers minus one, because one more is needed for going first. Blue wins with the full difference to spare.' },
    { q: 'Is this a fair game?', a: 'With a row that looks the same for both colours the one who begins loses. Going first is a burden when everybody has a fixed supply of moves.' },
  ],
  related: ['copy-your-opponent', 'break-the-bar-of-chocolate', 'two-window-cleaners-on-one-ledge', 'remove-equal-neighbours'],
}
