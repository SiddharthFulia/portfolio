const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const M = 1000000007
const fields = (n) => (n === 1 ? '1 square' : `${n} squares`)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
// The true numbers for the drawing, never more than a few squares.
const tableOf = (n) => { const t = [1]; for (let s = 1; s <= n; s++) t.push(t.slice(Math.max(0, s - 6)).reduce((a, b) => a + b, 0)); return t }

export default {
  rank: 19006,
  title: 'Ways to reach a sum with a die',
  also: ['dice combinations', 'ordered sums with parts from 1 to 6', 'hexanacci numbers'],
  level: 'easy',
  sections: ['dp-grids', 'dp-advanced'],
  parts: { 'dp-sequences': 'first-tables' },
  tags: ['dynamic programming', 'counting', 'remainders', 'recursion'],
  topics: [],
  about: 'Your token has to land on the home square exactly. Count the ways in which the throws of the die can bring it there.',

  task: [
    'In a board game your token is `squares` squares away from home. You throw a die with the numbers 1 to 6, move on by what it shows, and throw again, as often as you need.',
    'You have to land on the home square exactly. A throw that would take you past it does not count as a way.',
    'Return in how many ways the throws can bring you home. Their order matters: first 1 and then 2 is not the same as first 2 and then 1. If you are there already, that is 1 way, with no throw at all. The count can get huge, so return its remainder after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'waysHome',
    takes: { squares: { type: 'int', label: 'Squares to go', min: 0, max: 200000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { squares: 7 }, out: 63, why: 'After a first throw of 1, 2, 3, 4, 5 or 6 there are 32, 16, 8, 4, 2 and 1 ways to go on. That makes 63. No single throw takes you home.' },
    { in: { squares: 3 }, out: 4, why: 'The throws can be 1 1 1, 1 2, 2 1 or just 3.' },
    { in: { squares: 2 }, out: 2, why: 'Two throws of 1, or one throw of 2. A 3 or more would lead past home.' },
  ],
  limits: [
    { is: '0 to 200,000 squares', so: 'For 33 squares there are more than 3 billion ways already. They can’t be made one by one.' },
    { is: 'The remainder is below 1,000,000,007', so: 'One sum of two fits into 32 bits, one of six does not. Use 64 bits for it in Java and C++.', met: ({ squares }) => squares > 30 },
  ],
  hints: [
    'You have just thrown a 2. What is left to do, and how does it compare with the question you began with?',
    'So the number of ways for 7 squares is a sum of six other numbers. Which ones? Which number does it all start from?',
    'Work out the small distances first and write them down. From one distance to the next the six numbers hardly change: one comes in, one goes out.',
  ],
  asks: {
    views: { way: { type: 'row', label: 'squares in front of you, the last is home', index: false }, throws: { type: 'row', label: 'throws', index: false } },
    *steps({ squares }) {
      const board = range(1, squares + 1)
      const draw = (say, throws, look = 'pair') => { let at = -1; const stops = throws.map((t) => (at += t)); return { say, way: { cells: board, tone: { [look]: stops.filter((i) => i < squares), ...(throws.length ? {} : { now: [squares - 1] }) } }, throws: { cells: throws.length ? throws : [''] } } }
      yield draw('Seven squares to go. The last of them is home.', [])
      yield draw('A 1 and then a 6 take the token home. That is one way.', [1, 6], 'good')
      yield draw('First the 6 and then the 1 is another way, because the order counts.', [6, 1], 'good')
      yield draw('Three throws are fine as well, also with the same number twice.', [3, 1, 3], 'good')
      yield draw('5 and 4 would lead two squares past home. That is no way.', [5, 4], 'bad')
      yield draw('All in all there are 63 ways. Return 63.', [1, 1, 1, 1, 1, 1, 1], 'good')
    },
  },
  hidden: [
    { name: 'Already home', in: { squares: 0 }, breaks: 'Answering 0 because there is nothing to throw. The empty row of throws is a way, and all other numbers grow out of this 1.', catches: ['Says 0 ways when already home'] },
    { name: 'One square', in: { squares: 1 }, breaks: 'Counting throws that go past home. A 2 to a 6 is too much here, only the 1 fits.', catches: ['Counts throws that go past home'] },
    { name: 'One throw is enough', in: { squares: 6 }, breaks: 'A loop over the throws that ends at 5. The single 6 is one of the 32 ways.', catches: ['Forgets the 6'] },
    { name: 'Two throws are needed', in: { squares: 8 }, breaks: 'Doubling the number for each square. That is right up to 6, and here it gives 128 instead of 125.', catches: ['Doubles it for each square', 'Counts each group of throws once'] },
    { name: 'Twenty squares', in: { squares: 20 }, breaks: 'Small mistakes that grow with the distance, such as a window of seven numbers.', catches: ['Forgets the 6', 'Counts throws that go past home'] },
    { name: 'The first remainder', make: () => ({ squares: 32 }), want: () => 721441089, breaks: 'Forgetting the remainder. 1,721,441,096 ways are more than 1,000,000,007.', catches: ['every-throw'] },
    { name: 'Forty-three squares', make: () => ({ squares: 43 }), want: () => 926363400, breaks: 'Taking a number out of a sum of remainders without a look at the sign. Here the sum falls below zero for the first time.', catches: ['every-throw', 'Lets the remainder fall below zero'] },
    { name: 'Sixty squares', make: () => ({ squares: 60 }), want: () => 661099778, breaks: 'Dividing only at the end in JavaScript. The count has 18 digits, and a number there is exact up to 15 or 16.', catches: ['every-throw'] },

    { name: 'Half the largest distance', make: () => ({ squares: 100000 }), want: () => 797925478, breaks: 'Working with the full count. It has almost 30,000 digits here.', catches: ['every-throw'] },
    { name: 'The largest distance', size: 200000, make: 'worst', breaks: 'Asking on from throw to throw. Even if every answer is kept, such questions nest up to 200,000 deep.', catches: ['every-throw'] },
  ],
  random: (r, n = null) => ({ squares: n ?? r.int(0, 8) }),

  worst: (n) => ({ squares: n }),

  approaches: [
    {
      id: 'every-throw',
      name: 'Try every throw',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'From 20 squares on the work for one more square is about 1.98 times as much. 20 squares take a million questions, 40 squares more than 800 billion.',
      idea: [
        'The first throw is a 1, 2, 3, 4, 5 or 6. After it, fewer squares are left, and for them the question is the same as before. So ask it again for each of the six and add the answers.',
        'With 0 squares left you are home, and that counts as 1. Throws that go past home are never tried.',
      ],
      right: 'Two ways with a different first throw are different, and each way has exactly one first throw. So the six answers together count every way once. The distance gets smaller with each question, so the questions end at 0.',
      use: 'For up to 25 squares. It is the task written down as it is told, and it shows which answers are worth keeping.',
      views: { table: { type: 'grid', label: 'ways by squares to go' } },
      *steps({ squares }) {
        const t = tableOf(squares)
        if (!squares) { yield { at: 'home', say: 'No square is left. Being home counts as 1 way.', vars: {}, table: { rows: [[1]], top: [0], left: ['ways'], tone: { good: [[0, 0]] } } }; return 1 }
        const known = Array(squares + 1).fill('')
        const draw = (at, say, vars, tone, arrows = []) => ({ at, say, vars, table: { rows: [[...known]], top: range(0, squares + 1), left: ['ways'], tone, arrows } })
        yield draw('throw', `${fields(squares)} to go. Try each first throw, and ask the same question for what is left.`, { squares }, { now: [[0, squares]] })
        known[0] = 1
        yield draw('home', 'The questions go on until 0 squares are left. Being home counts as 1 way.', {}, { good: [[0, 0]] })
        let sum = 0
        for (let throwing = 1; throwing <= Math.min(6, squares); throwing++) {
          const left = squares - throwing
          known[left] = t[left]
          sum += t[left]
          yield draw(left ? 'throw' : ['throw', 'home'], `Throw a ${throwing} first. ${left ? `Then ${left === 1 ? '1 square is' : `${left} squares are`} left, and from there ${t[left] === 1 ? '1 way leads' : `${t[left]} ways lead`} home.` : 'That takes you home at once.'} Sum so far: ${sum}.`, { ways: sum }, { now: [[0, squares]], pair: [[0, left]] }, [[[0, squares], [0, left]]])
        }
        known[squares] = sum
        yield draw('end', `${ways(sum)} for ${fields(squares)}. But the small distances were asked for again and again on the way.`, { ways: sum }, { good: [[0, squares]] })
        return sum % M
      },
      code: {
        python: `
def ways_home(squares):
    if squares == 0:
        return 1                                       #@ home
    ways = 0
    for throw in range(1, min(6, squares) + 1):
        ways += ways_home(squares - throw)             #@ throw
    return ways % 1_000_000_007                        #@ end
`,
        js: `
function waysHome(squares) {
  if (squares === 0) return 1;                         //@ home
  let ways = 0;
  for (let thrown = 1; thrown <= Math.min(6, squares); thrown++) {
    ways += waysHome(squares - thrown);                //@ throw
  }
  return ways % 1000000007;                            //@ end
}
`,
        java: `
class Solution {
  static int waysHome(int squares) {
    if (squares == 0) return 1;                        //@ home
    long ways = 0;
    for (int thrown = 1; thrown <= Math.min(6, squares); thrown++) {
      ways += waysHome(squares - thrown);              //@ throw
    }
    return (int) (ways % 1_000_000_007);               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int waysHome(int squares) {
  if (squares == 0) return 1;                          //@ home
  long long ways = 0;
  for (int thrown = 1; thrown <= min(6, squares); thrown++) {
    ways += waysHome(squares - thrown);                //@ throw
  }
  return ways % 1000000007;                            //@ end
}
`,
      },
    },
    {
      id: 'add-six',
      name: 'Add up the six numbers before',
      time: 'O(n)', space: 'O(n)',
      cost: 'Six additions for each distance. 200,000 squares take 1.2 million of them.',
      idea: [
        'Turn it round and begin with the small distances. For 0 squares the answer is 1. Write it down.',
        'For each larger distance the throws lead to one of the six distances before it, and their answers stand in the list already. Add them up. Near the start there are fewer than six, and then you add what is there.',
      ],
      right: 'Every way for a distance begins with a throw of 1 to 6 and goes on with a way for what is left. The list holds the full count for each of these smaller distances, since they were worked out first. So the sum is the full count for this distance.',
      use: 'Whenever the steps are few. With other dice you change only the numbers in the inner loop.',
      views: { table: { type: 'grid', label: 'ways by squares to go' } },
      *steps({ squares }) {
        const t = tableOf(squares)
        const draw = (at, say, upTo, tone, arrows = []) => ({ at, say, vars: {}, table: { rows: [t.map((x, i) => (i <= upTo ? x : ''))], top: range(0, squares + 1), left: ['ways'], tone, arrows } })
        yield draw('begin', '0 squares to go: 1 way, without a throw.', 0, { now: [[0, 0]] })
        for (let s = 1; s <= squares; s++) {
          const first = Math.max(0, s - 6), parts = range(first, s)
          yield draw(['add', 'write'], `${fields(s)} to go. A throw leads to one of the ${parts.length === 1 ? 'distances before: only 0' : `${parts.length} distances before`}. ${parts.length === 1 ? '' : `${parts.map((i) => t[i]).join(' + ')} = `}${parts.length === 1 ? `So ${ways(t[s])}` : t[s]}.${first > 0 ? ` A throw of ${s} does not exist, so 0 is out of reach.` : ''}`, s, { now: [[0, s]], pair: parts.map((i) => [0, i]) })
        }
        yield draw('end', `${ways(t[squares])} for ${fields(squares)}.`, squares, { good: [[0, squares]] })
        return t[squares] % M
      },
      code: {
        python: `
def ways_home(squares):
    ways = [1]                                         #@ begin
    for left in range(1, squares + 1):
        total = 0
        for throw in range(1, min(6, left) + 1):
            total += ways[left - throw]                #@ add
        ways.append(total % 1_000_000_007)             #@ write
    return ways[squares]                               #@ end
`,
        js: `
function waysHome(squares) {
  const ways = [1];                                    //@ begin
  for (let left = 1; left <= squares; left++) {
    let total = 0;
    for (let thrown = 1; thrown <= Math.min(6, left); thrown++) {
      total += ways[left - thrown];                    //@ add
    }
    ways.push(total % 1000000007);                     //@ write
  }
  return ways[squares];                                //@ end
}
`,
        java: `
class Solution {
  static int waysHome(int squares) {
    long[] ways = new long[squares + 1];
    ways[0] = 1;                                       //@ begin
    for (int left = 1; left <= squares; left++) {
      long total = 0;
      for (int thrown = 1; thrown <= Math.min(6, left); thrown++) {
        total += ways[left - thrown];                  //@ add
      }
      ways[left] = total % 1_000_000_007;              //@ write
    }
    return (int) ways[squares];                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int waysHome(int squares) {
  vector<long long> ways(squares + 1);
  ways[0] = 1;                                         //@ begin
  for (int left = 1; left <= squares; left++) {
    long long total = 0;
    for (int thrown = 1; thrown <= min(6, left); thrown++) {
      total += ways[left - thrown];                    //@ add
    }
    ways[left] = total % 1000000007;                   //@ write
  }
  return ways[squares];                                //@ end
}
`,
      },
    },
    {
      id: 'one-in-one-out',
      name: 'One number in, one number out',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two additions for each distance, no matter how many sides the die has. 200,000 squares take 400,000 of them.',
      idea: [
        'For 7 squares you add the numbers of 1 to 6, for 8 squares those of 2 to 7. Five of the six are the same. So don’t add them again.',
        'Carry their sum along. It **is** the answer for the next distance. Write it down, put it into the sum as the newest number, and as soon as the window holds more than six, take the oldest one out.',
      ],
      right: 'Before each distance the sum holds exactly the numbers that one throw can lead to, up to six of them. That is true at the start, where it holds only the 1 for home. And it stays true, because each round adds the newest number and takes out the one that is now seven away. The remainder is taken from every sum, and taking out a number can make it negative, so the divisor is added once.',
      use: 'When there are many choices, such as a wheel with 1 to 1,000. It is a sliding window over the answers themselves.',
      views: { table: { type: 'row', label: 'ways by squares to go, a frame for the window' } },
      *steps({ squares }) {
        const t = [1]
        let window = 1
        const draw = (at, say, vars, tone, span) => ({ at, say, vars, table: { cells: range(0, squares + 1).map((i) => t[i] ?? ''), tone, span: span ? { window: span } : {} } })
        yield draw('begin', '0 squares to go: 1 way. The window holds this one number, so its sum is 1.', { window }, { now: [0] }, [0, 0])
        for (let left = 1; left <= squares; left++) {
          const next = window, out = left >= 6 ? t[left - 6] : 0
          t.push(next)
          window = 2 * next - out
          yield draw(['write', 'in', ...(out ? ['out'] : [])], `The sum ${next} is the answer for ${left}. ${out ? `It goes in, and the ${out} at ${left - 6} is too far away now, so it goes out: ${next} + ${next} - ${out} = ${window}.` : `It goes into the window as well: ${next} + ${next} = ${window}.`}`, { window }, { now: [left], ...(out ? { bad: [left - 6] } : {}) }, [out ? left - 5 : 0, left])
        }
        yield draw('end', `${ways(t[squares])} for ${fields(squares)}.`, {}, { good: [squares] })
        return t[squares] % M
      },
      code: {
        python: `
def ways_home(squares):
    ways, window = [1], 1                              #@ begin
    for left in range(1, squares + 1):
        ways.append(window)                            #@ write
        window += ways[left]                           #@ in
        if left >= 6:
            window -= ways[left - 6]                   #@ out
        window %= 1_000_000_007
    return ways[squares]                               #@ end
`,
        js: `
function waysHome(squares) {
  const divisor = 1000000007, ways = [1];              //@ begin
  let window = 1;                                      //@ begin
  for (let left = 1; left <= squares; left++) {
    ways.push(window);                                 //@ write
    window += ways[left];                              //@ in
    if (left >= 6) window += divisor - ways[left - 6];  //@ out
    window %= divisor;
  }
  return ways[squares];                                //@ end
}
`,
        java: `
class Solution {
  static int waysHome(int squares) {
    long divisor = 1_000_000_007, window = 1;          //@ begin
    long[] ways = new long[squares + 1];
    ways[0] = 1;                                       //@ begin
    for (int left = 1; left <= squares; left++) {
      ways[left] = window;                             //@ write
      window += ways[left];                            //@ in
      if (left >= 6) window += divisor - ways[left - 6];  //@ out
      window %= divisor;
    }
    return (int) ways[squares];                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int waysHome(int squares) {
  long long divisor = 1000000007, window = 1;          //@ begin
  vector<long long> ways(squares + 1);
  ways[0] = 1;                                         //@ begin
  for (int left = 1; left <= squares; left++) {
    ways[left] = window;                               //@ write
    window += ways[left];                              //@ in
    if (left >= 6) window += divisor - ways[left - 6];  //@ out
    window %= divisor;
  }
  return ways[squares];                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Doubles it for each square',
      js: `
function waysHome(squares) {
  let ways = 1;
  for (let i = 1; i < squares; i++) ways = (ways * 2) % 1000000007;
  return ways;
}
`,
    },
    {
      name: 'Counts each group of throws once',
      js: `
function waysHome(squares) {
  const ways = [1, ...new Array(squares).fill(0)];
  for (let thrown = 1; thrown <= 6; thrown++) {
    for (let left = thrown; left <= squares; left++) {
      ways[left] = (ways[left] + ways[left - thrown]) % 1000000007;
    }
  }
  return ways[squares];
}
`,
    },
    {
      name: 'Counts throws that go past home',
      js: `
function waysHome(squares) {
  const ways = [1];
  for (let left = 1; left <= squares; left++) {
    let total = 0;
    for (let thrown = 1; thrown <= 6; thrown++) total += ways[Math.max(0, left - thrown)];
    ways.push(total % 1000000007);
  }
  return ways[squares];
}
`,
    },
    {
      name: 'Forgets the 6',
      js: `
function waysHome(squares) {
  const ways = [1];
  for (let left = 1; left <= squares; left++) {
    let total = 0;
    for (let thrown = 1; thrown < 6; thrown++) total += ways[left - thrown] ?? 0;
    ways.push(total % 1000000007);
  }
  return ways[squares];
}
`,
    },
    {
      name: 'Says 0 ways when already home',
      js: `
function waysHome(squares) {
  if (squares === 0) return 0;
  const ways = [1];
  for (let left = 1; left <= squares; left++) {
    let total = 0;
    for (let thrown = 1; thrown <= 6; thrown++) total += ways[left - thrown] ?? 0;
    ways.push(total % 1000000007);
  }
  return ways[squares];
}
`,
    },
    {
      name: 'Lets the remainder fall below zero',
      js: `
function waysHome(squares) {
  const ways = [1];
  let window = 1;
  for (let left = 1; left <= squares; left++) {
    ways.push(window);
    window = (window + ways[left] - (ways[left - 6] ?? 0)) % 1000000007;
  }
  return ways[squares];
}
`,
    },
  ],
  mistakes: [
    { title: 'Seeing 1, 2, 4, 8, 16, 32 and doubling on', text: 'The pattern holds as long as one throw can do it all. From 7 squares on a single throw is no longer enough, and then the oldest number drops out of the sum.', wrong: 'Doubles it for each square', shows: { squares: 7 } },
    { title: 'Counting groups instead of rows', text: 'With the loop over the throws on the outside, 1 2 and 2 1 are counted once. That is the count for paying an amount with coins. Here the order matters, so the distance belongs on the outside.', wrong: 'Counts each group of throws once', shows: { squares: 3 } },
    { title: 'Letting a 6 finish every distance', text: 'In some games you may go past home. Here you have to land on it. So with 2 squares to go only a 1 or a 2 is of any use.', wrong: 'Counts throws that go past home', shows: { squares: 3 } },
    { title: 'Beginning with a 0', text: 'For 0 squares the count is 1, the empty row of throws. Whoever writes a 0 there gets 0 for everything, or needs special cases for the first six distances.', wrong: 'Says 0 ways when already home', shows: { squares: 0 } },
    { title: 'Subtracting without a look at the sign', text: 'In JavaScript, Java and C++ the remainder of a negative number is negative. Add the divisor before you divide. Python gives a remainder from 0 upwards by itself.' },
  ],
  questions: [
    { q: 'How likely is it to land on a certain square?', a: 'That is another question, because long rows of throws are less likely than short ones. Take the mean of the six numbers before instead of their sum. Far from the start the chance settles near 2 in 7, since a throw moves 3.5 squares on average.' },
    { q: 'What if the number of throws is given?', a: 'Then the distance alone is no longer enough, and the table needs a second side for the number of throws. That is a question of its own, see the links.' },
    { q: 'Do I need the whole list?', a: 'Only its last six numbers. A list with six places, used in a ring, is enough. For 200,000 squares the whole list is no burden.' },
    { q: 'Is there a way for a distance of a billion billion?', a: 'Yes. One round of the loop can be written as a table of 6 by 6 numbers, and powers of a table can be found by squaring. That takes about 60 squarings.' },
  ],
  related: ['ways-to-climb-the-stairs', 'ways-to-throw-a-sum', 'ways-to-pay-an-amount', 'each-number-is-the-sum-of-the-three-before', 'chance-to-stop-within-a-range', 'a-very-long-staircase'],
}
