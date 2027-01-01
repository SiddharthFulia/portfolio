const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const boardsSaid = (n) => (n === 1 ? '1 board' : `${n} boards`)
const letter = (colour) => 'ABCDEF'[colour - 1]

export default {
  rank: 19003,
  title: 'Ways to paint a fence',
  also: ['paint fence', 'colour posts with at most two adjacent alike'],
  level: 'easy',
  parts: { 'dp-sequences': 'first-tables' },
  tags: ['dynamic programming', 'counting', 'recursion'],
  topics: [],
  about: 'Every board of a fence gets a colour, but never three in a row the same. Count the ways to paint it.',

  task: [
    'A fence has `boards` boards side by side, and there are pots with `colours` different colours. Every board gets one colour.',
    'Two boards next to each other may look the same. Three in a row may not. You don’t have to use every colour.',
    'Return in how many ways the fence can be painted. Two ways are different if at least one board has another colour.',
  ],
  call: {
    name: 'waysToPaint',
    takes: {
      boards: { type: 'int', label: 'Boards of the fence', min: 1, max: 20, most: 6 },
      colours: { type: 'int', label: 'Colours', min: 1, max: 6, most: 3 },
    },
    gives: 'long',
  },
  examples: [
    { in: { boards: 4, colours: 2 }, out: 10, why: 'There are 2 · 2 · 2 · 2 = 16 rows of two colours. Six of them have three in a row the same: AAAA, AAAB, BAAA and the same three with A and B exchanged.' },
    { in: { boards: 2, colours: 3 }, out: 9, why: 'With two boards there are no three in a row, so all 3 · 3 ways are allowed. In three of them both boards look the same.' },
    { in: { boards: 1, colours: 3 }, out: 3, why: 'A single board can have any of the three colours.' },
    { in: { boards: 3, colours: 1 }, out: 0, why: 'With one colour all three boards have to look the same, and that is not allowed.' },
  ],
  limits: [
    { is: '1 to 20 boards and 1 to 6 colours', so: 'Painting 20 boards in six colours in every way takes more than 2 million billion tries.' },
    { is: 'The answer has up to 16 digits', so: 'That is too large for 32 bits. Java and C++ need a `long`.', met: ({ boards, colours }) => boards === 20 && colours === 6 },
  ],
  hints: [
    'Suppose all boards but the last are painted. What do you have to know about them to see which colours the last one may have?',
    'Only whether the last two boards look the same. So count two kinds of fences: those that end with two alike, and those that end with two different boards.',
    'How does a fence of each kind grow by one board? One kind leaves you every colour but one. The other leaves you all colours, and one of them leads to the first kind.',
  ],
  asks: {
    views: { fence: { type: 'row', label: 'colour of each board', index: false } },
    *steps({ boards, colours }) {
      const draw = (say, cells, tone = {}) => ({ say, fence: { cells, tone } })
      yield draw(`A fence with ${boards} boards, and ${colours} colours, A and B.`, ['', '', '', ''])
      yield draw('Two boards side by side may look the same. This fence is fine.', ['A', 'A', 'B', 'B'], { good: [0, 1, 2, 3] })
      yield draw('Three in a row may not. This one does not count.', ['B', 'A', 'A', 'A'], { bad: [1, 2, 3] })
      yield draw('Three boards with the same colour are allowed if another one stands between them.', ['A', 'A', 'B', 'A'], { good: [0, 1, 2, 3] })
      yield draw('Of the 16 rows of A and B, six have three in a row. The other 10 are allowed, so return 10.', ['A', 'B', 'B', 'A'], { good: [0, 1, 2, 3] })
    },
  },
  hidden: [
    { name: 'One board', in: { boards: 1, colours: 6 }, breaks: 'Code that begins with two boards. It answers 36 here, but a single board has only 6 colours to choose from.', catches: ['Begins with two boards'] },
    { name: 'Two boards', in: { boards: 2, colours: 2 }, breaks: 'Forbidding any two neighbours that look the same. AA and BB are allowed.', catches: ['Never lets two neighbours look alike'] },
    { name: 'Two boards, one colour', in: { boards: 2, colours: 1 }, breaks: 'The same mistake with one colour. AA is a way to paint this fence, the only one.', catches: ['Never lets two neighbours look alike'] },
    { name: 'The first fence with a rule', in: { boards: 3, colours: 2 }, breaks: 'Letting a pair grow by its own colour. AAA and BBB have to go, so 6 of the 8 rows are left.', catches: ['Lets a third board follow a pair', 'Counts all colours as different'] },
    { name: 'A long fence, one colour', in: { boards: 20, colours: 1 }, breaks: 'Code that counts the one-coloured fence. From three boards on there is no way at all.', catches: ['Lets a third board follow a pair'] },
    { name: 'Eight boards, three colours', in: { boards: 8, colours: 3 }, breaks: 'Small slips that grow with each board. Without any rule there are 6,561 ways, without pairs 384. The truth lies in between.', catches: ['Lets a third board follow a pair', 'Never lets two neighbours look alike', 'Counts all colours as different'] },
    { name: 'Thirteen boards, six colours', make: () => ({ boards: 13, colours: 6 }), want: () => 9931593750, breaks: 'Counting in 32 bits. With 12 boards the answer still fits, with 13 it is almost 10 billion.', catches: ['every-painting', 'Counts in 32 bits'] },
    { name: 'The largest fence', make: () => ({ boards: 20, colours: 6 }), want: () => 2340135070312500, breaks: 'Trying the ways one by one. There are more than 2 million billion allowed ones.', catches: ['every-painting', 'Counts in 32 bits'] },
  ],
  random: (r, n = r.int(1, 6)) => ({ boards: Math.min(n, 20), colours: r.int(1, 3) }),
  worst: (n) => ({ boards: n, colours: 3 }),

  approaches: [
    {
      id: 'every-painting',
      name: 'Paint it in every way',
      time: 'O(kⁿ)', space: 'O(n)',
      cost: 'n is the number of boards and k the number of colours. Each board has up to k choices, so there are up to kⁿ rows. For 20 boards and two colours that is a million, for six colours 3,656 million million.',
      idea: [
        'Paint the boards from left to right. Give each one every colour in turn, and leave a colour out if the two boards before it both have it.',
        'Each time the last board is painted, one more way is found.',
      ],
      right: 'Every row of colours that keeps the rule is built exactly once, board by board. A colour is left out only when it would be the third in a row, and no such row may be counted, whatever follows.',
      use: 'For short fences, and to check the other two.',
      views: { fence: { type: 'row', label: 'colour of each board' } },
      *steps({ boards, colours }) {
        const fence = []
        let count = 0, refused = 0
        const shown = { done: 0, refused: 0 }
        const draw = (at, say, tone = {}, cells = fence) => ({ at, say, vars: { count }, fence: { cells: range(0, boards).map((i) => (cells[i] ? letter(cells[i]) : '')), tone } })
        yield draw([], `Begin with the first board and try ${colours === 1 ? 'the one colour' : `each of the ${colours} colours`}.`)
        function* paint(board) {
          if (board === boards) {
            count++
            if (shown.done++ < 5) yield draw('done', `${fence.map(letter).join('')} is painted to the end and keeps the rule. That is way number ${count}.`, { good: range(0, boards) })
            return
          }
          for (let colour = 1; colour <= colours; colour++) {
            if (board > 1 && fence[board - 1] === colour && fence[board - 2] === colour) {
              refused++
              if (shown.refused++ < 2) yield draw('rule', `Board ${board} cannot be ${letter(colour)}: the two before it have this colour already. ${colour < colours ? 'Try the next colour.' : 'Go back.'}`, { bad: [board - 2, board - 1], now: [board] })
              continue
            }
            fence.push(colour)
            yield* paint(board + 1)
            fence.pop()
          }
        }
        yield* paint(0)
        yield draw('end', `${count > 5 ? 'The others follow in the same way. ' : ''}${ways(count)} in all. A third board in a row was refused ${refused === 1 ? 'once' : `${refused} times`}.`)
        return count
      },
      code: {
        python: `
def ways_to_paint(boards, colours):
    def paint(board, last, before):
        if board == boards:
            return 1                                   #@ done
        ways = 0
        for colour in range(1, colours + 1):
            if colour == last == before:
                continue                               #@ rule
            ways += paint(board + 1, colour, last)
        return ways

    return paint(0, 0, -1)                             #@ end
`,
        js: `
function waysToPaint(boards, colours) {
  function paint(board, last, before) {
    if (board === boards) return 1;                    //@ done
    let ways = 0;
    for (let colour = 1; colour <= colours; colour++) {
      if (colour === last && last === before) continue;  //@ rule
      ways += paint(board + 1, colour, last);
    }
    return ways;
  }
  return paint(0, 0, -1);                              //@ end
}
`,
        java: `
class Solution {
  static long waysToPaint(int boards, int colours) {
    return paint(boards, colours, 0, 0, -1);           //@ end
  }

  static long paint(int boards, int colours, int board, int last, int before) {
    if (board == boards) return 1;                     //@ done
    long ways = 0;
    for (int colour = 1; colour <= colours; colour++) {
      if (colour == last && last == before) continue;  //@ rule
      ways += paint(boards, colours, board + 1, colour, last);
    }
    return ways;
  }
}
`,
        cpp: `
long long paint(int boards, int colours, int board, int last, int before) {
  if (board == boards) return 1;                       //@ done
  long long ways = 0;
  for (int colour = 1; colour <= colours; colour++) {
    if (colour == last && last == before) continue;    //@ rule
    ways += paint(boards, colours, board + 1, colour, last);
  }
  return ways;
}

long long waysToPaint(int boards, int colours) {
  return paint(boards, colours, 0, 0, -1);             //@ end
}
`,
      },
    },
    {
      id: 'alike-or-different',
      name: 'Two counts: the last two alike or different',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one multiplication for each board. For 20 boards that is 19 rounds.',
      idea: [
        'To paint the next board you don’t have to know the whole fence, only whether its last two boards look the same. So sort all fences into two groups, `alike` and `different`, and count each group.',
        'A board in the same colour may be added to the fences of the group `different` only. They become the new group `alike`.',
        'A board in another colour may be added to every fence, in k − 1 ways. All of these become the new group `different`.',
      ],
      right: 'Each longer fence comes from exactly one shorter one, the same fence without its last board. So none is counted twice and none is missed. Within a group every fence can grow in the same number of ways, and that is why a count is enough and nobody has to list the fences.',
      use: 'The one to begin with. It carries over to rules such as “at most four in a row”: then there are four groups.',
      views: { counts: { type: 'grid', label: 'fences of each length, by their last two boards' } },
      *steps({ boards, colours }) {
        const alike = [0], different = [colours], k = colours - 1
        const draw = (at, say, vars, upTo, tone, arrows = []) => ({ at, say, vars, counts: { rows: [alike, different].map((row) => range(0, boards).map((i) => (i < upTo ? row[i] : ''))), top: range(1, boards + 1), left: ['alike', 'different'], tone, arrows } })
        yield draw('begin', `One board: ${ways(colours)}. It has no neighbour, so it counts as different.`, { alike: 0, different: colours }, 1, { now: [[1, 0]] })
        for (let i = 1; i < boards; i++) {
          alike.push(different[i - 1])
          different.push((alike[i - 1] + different[i - 1]) * k)
          const vars = { alike: alike[i], different: different[i] }
          yield draw('other', `Board ${i + 1} in another colour: every fence can grow, in ${k} ${k === 1 ? 'way' : 'ways'} each. (${alike[i - 1]} + ${different[i - 1]}) · ${k} = ${different[i]}.`, { alike: alike[i - 1], different: different[i - 1], longer: different[i] }, i, { pair: [[0, i - 1], [1, i - 1]] })
          yield draw('same', `In the same colour: only where the last two differ. So ${alike[i]} ${alike[i] === 1 ? 'fence ends' : 'fences end'} with two alike, and ${different[i]} with two different.`, vars, i + 1, { pair: [[1, i - 1]], now: [[0, i], [1, i]] }, [[[1, i - 1], [0, i]], [[0, i - 1], [1, i]], [[1, i - 1], [1, i]]])
        }
        const total = alike.at(-1) + different.at(-1)
        yield draw('end', `${boardsSaid(boards)}: ${alike.at(-1)} + ${different.at(-1)} = ${ways(total)}.`, { alike: alike.at(-1), different: different.at(-1) }, boards, { good: [[0, boards - 1], [1, boards - 1]] })
        return total
      },
      code: {
        python: `
def ways_to_paint(boards, colours):
    alike, different = 0, colours                      #@ begin
    for _ in range(1, boards):
        longer = (alike + different) * (colours - 1)   #@ other
        alike = different                              #@ same
        different = longer                             #@ same
    return alike + different                           #@ end
`,
        js: `
function waysToPaint(boards, colours) {
  let alike = 0, different = colours;                  //@ begin
  for (let i = 1; i < boards; i++) {
    const longer = (alike + different) * (colours - 1);  //@ other
    alike = different;                                 //@ same
    different = longer;                                //@ same
  }
  return alike + different;                            //@ end
}
`,
        java: `
class Solution {
  static long waysToPaint(int boards, int colours) {
    long alike = 0, different = colours;               //@ begin
    for (int i = 1; i < boards; i++) {
      long longer = (alike + different) * (colours - 1);  //@ other
      alike = different;                               //@ same
      different = longer;                              //@ same
    }
    return alike + different;                          //@ end
  }
}
`,
        cpp: `
long long waysToPaint(int boards, int colours) {
  long long alike = 0, different = colours;            //@ begin
  for (int i = 1; i < boards; i++) {
    long long longer = (alike + different) * (colours - 1);  //@ other
    alike = different;                                 //@ same
    different = longer;                                //@ same
  }
  return alike + different;                            //@ end
}
`,
      },
    },
    {
      id: 'last-stripe',
      name: 'Cut off the last stripe',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one multiplication for each board from the third on, and two numbers to remember.',
      idea: [
        'Look at a finished fence as stripes: neighbouring boards of the same colour belong together. The rule says that every stripe has one board or two.',
        'Cut off the last stripe. What stays is a shorter fence that keeps the rule, one or two boards shorter. The stripe itself can have any colour but the one in front of it, so k − 1 colours.',
        'So the ways for n boards are (k − 1) times the ways for n − 1 and for n − 2 boards together.',
      ],
      right: 'The last stripe of a fence is either one board or two, never both, so the two cases don’t overlap, and there is no third case. And any fence that keeps the rule can be given such a stripe back, in k − 1 colours. With one or two boards nothing can go wrong yet, so those counts are k and k · k, and the cutting begins at three.',
      use: 'When you want a formula in one line. It also shows why the numbers grow like those of Fibonacci: with two colours they are exactly those, doubled.',
      views: { stripes: { type: 'grid', label: 'the last stripe has one board or two' }, counts: { type: 'grid', label: 'ways for each number of boards' } },
      *steps({ boards, colours }) {
        const k = colours - 1, all = [colours, colours * colours]
        const fence = (n) => ({ rows: [range(0, boards).map((i) => (i >= n ? '' : i === n - 1 ? 'X' : '·')), range(0, boards).map((i) => (i >= n || n < 2 ? '' : i >= n - 2 ? 'X' : '·'))], left: ['one', 'two'], tone: { good: [[0, n - 1], ...(n > 1 ? [[1, n - 2], [1, n - 1]] : [])], gone: [0, 1].flatMap((r) => range(n, boards).map((i) => [r, i])) } })
        const counts = (upTo, tone, arrows = []) => ({ rows: [range(0, boards).map((i) => (i < upTo ? all[i] : ''))], top: range(1, boards + 1), left: ['ways'], tone, arrows })
        if (boards === 1) {
          yield { at: ['begin', 'one'], say: `A single board can have each colour: ${ways(colours)}.`, vars: {}, stripes: fence(1), counts: counts(1, { good: [[0, 0]] }) }
          return colours
        }
        yield { at: 'begin', say: `One board: ${ways(colours)}. Two boards: ${colours} · ${colours} = ${colours * colours}, because two alike are allowed.`, vars: { before: colours, now: colours * colours }, stripes: fence(2), counts: counts(2, { now: [[0, 0], [0, 1]] }) }
        for (let i = 3; i <= boards; i++) {
          const [b, a] = [all[i - 2], all[i - 3]]
          yield { at: [], say: `${i} boards: the last stripe has one board, with ${b} fences in front of it, or two boards, with ${a} in front.`, vars: { before: a, now: b }, stripes: fence(i), counts: counts(i - 1, { pair: [[0, i - 3], [0, i - 2]] }) }
          all.push(k * (a + b))
          yield { at: ['add', 'move'], say: `The stripe may have ${k === 0 ? 'no other colour' : k === 1 ? 'one colour, not the one in front of it' : `${k} colours, not the one in front of it`}: ${k} · (${a} + ${b}) = ${all[i - 1]}.`, vars: { before: b, now: all[i - 1] }, stripes: fence(i), counts: counts(i, { pair: [[0, i - 3], [0, i - 2]], now: [[0, i - 1]] }) }
        }
        yield { at: 'end', say: `${boardsSaid(boards)} can be painted in ${ways(all[boards - 1])}.`, vars: { now: all[boards - 1] }, counts: counts(boards, { good: [[0, boards - 1]] }) }
        return all[boards - 1]
      },
      code: {
        python: `
def ways_to_paint(boards, colours):
    before, now = colours, colours * colours           #@ begin
    if boards == 1:
        return before                                  #@ one
    for _ in range(3, boards + 1):
        before, now = now, (colours - 1) * (before + now)  #@ add move
    return now                                         #@ end
`,
        js: `
function waysToPaint(boards, colours) {
  let before = colours, now = colours * colours;       //@ begin
  if (boards === 1) return before;                     //@ one
  for (let i = 3; i <= boards; i++) {
    const next = (colours - 1) * (before + now);       //@ add
    before = now;                                      //@ move
    now = next;                                        //@ move
  }
  return now;                                          //@ end
}
`,
        java: `
class Solution {
  static long waysToPaint(int boards, int colours) {
    long before = colours, now = colours * colours;    //@ begin
    if (boards == 1) return before;                    //@ one
    for (int i = 3; i <= boards; i++) {
      long next = (colours - 1) * (before + now);      //@ add
      before = now;                                    //@ move
      now = next;                                      //@ move
    }
    return now;                                        //@ end
  }
}
`,
        cpp: `
long long waysToPaint(int boards, int colours) {
  long long before = colours, now = colours * colours;  //@ begin
  if (boards == 1) return before;                      //@ one
  for (int i = 3; i <= boards; i++) {
    long long next = (colours - 1) * (before + now);   //@ add
    before = now;                                      //@ move
    now = next;                                        //@ move
  }
  return now;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never lets two neighbours look alike',
      js: `
function waysToPaint(boards, colours) {
  let ways = colours;
  for (let i = 1; i < boards; i++) ways *= colours - 1;
  return ways;
}
`,
    },
    {
      name: 'Lets a third board follow a pair',
      js: `
function waysToPaint(boards, colours) {
  let alike = 0, different = colours;
  for (let i = 1; i < boards; i++) {
    const all = alike + different;
    alike = all;
    different = all * (colours - 1);
  }
  return alike + different;
}
`,
    },
    {
      name: 'Counts all colours as different',
      js: `
function waysToPaint(boards, colours) {
  let alike = 0, different = colours;
  for (let i = 1; i < boards; i++) {
    const longer = (alike + different) * colours;
    alike = different;
    different = longer;
  }
  return alike + different;
}
`,
    },
    {
      name: 'Begins with two boards',
      js: `
function waysToPaint(boards, colours) {
  let before = colours, now = colours * colours;
  for (let i = 3; i <= boards; i++) [before, now] = [now, (colours - 1) * (before + now)];
  return now;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      why: 'Up to 12 boards every answer fits into 32 bits, so only longer fences with many colours show it.',
      js: `
function waysToPaint(boards, colours) {
  let alike = 0, different = colours;
  for (let i = 1; i < boards; i++) [alike, different] = [different, ((alike + different) * (colours - 1)) | 0];
  return (alike + different) | 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forbidding every pair', text: 'The rule is about three in a row. Two boards that look the same are fine, so “each board differs from the one before” counts far too few.', wrong: 'Never lets two neighbours look alike', shows: { boards: 4, colours: 2 } },
    { title: 'Letting a pair grow by its own colour', text: 'Only a fence whose last two boards differ may get one more board in the same colour. If all fences may, the rule is gone and every row of colours is counted.', wrong: 'Lets a third board follow a pair', shows: { boards: 3, colours: 1 } },
    { title: 'Taking k colours for “another colour”', text: 'Another colour than the last board means k − 1 choices. With k, the same colour is counted once more, although it has its own group already.', wrong: 'Counts all colours as different', shows: { boards: 2, colours: 2 } },
    { title: 'Forgetting the single board', text: 'A formula that begins with the counts for one and two boards has to return the first one when there is just one board. Without this case the answer is k · k.', wrong: 'Begins with two boards', shows: { boards: 1, colours: 3 } },
  ],
  questions: [
    { q: 'Why does a single board count as “different”?', a: 'Because the next board may have the same colour. What the group really says is whether one more board in the same colour is allowed, and after a single board it is.' },
    { q: 'What changes if at most three in a row may look alike?', a: 'Then a stripe has one, two or three boards, and the ways for n are (k − 1) times the three counts before it. With groups you need three of them: the last stripe has length one, two or three.' },
    { q: 'What if the first and the last board also stand side by side?', a: 'In a round fence the last stripe can join the first one, so the simple cut does not work any more. Fix the length and colour of the first stripe, count the rest as here, and leave out the fences whose ends would join to three or more.' },
    { q: 'How do the numbers grow?', a: 'With two colours each length has 1.62 times as many ways as the one before, like the Fibonacci numbers. With six colours it is about 5.85 times, a little less than the 6 you would have without the rule.' },
  ],
  related: ['ways-to-climb-the-stairs', 'paint-a-row-of-houses', 'ways-to-read-digits-as-letters'],
}
