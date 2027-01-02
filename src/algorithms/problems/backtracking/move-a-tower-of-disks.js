const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const task = (k, from, to) => `${k}: ${from}→${to}`
const smaller = (k) => (k === 2 ? 'disk 1' : `the ${k - 1} smaller disks`)
const PEGS = { type: 'grid', label: 'the pegs 0, 1 and 2' }

// Three pegs, each a list of disks from the bottom to the top
function table(n) {
  const pegs = [range(0, n).map((i) => n - i), [], []]
  const at = (peg) => [n - pegs[peg].length, peg]
  return {
    pegs,
    top: (peg) => pegs[peg].at(-1),
    // Moves the top disk and says what the place looked like before
    move(from, to) {
      const disk = pegs[from].at(-1), a = at(from), under = pegs[to].at(-1)
      pegs[from].pop(); pegs[to].push(disk)
      return { disk, under, a, b: at(to) }
    },
    draw: (tone = {}, arrows = []) => ({ rows: range(0, n).map((r) => pegs.map((peg) => peg[n - 1 - r] ?? '')), top: [0, 1, 2], tone, arrows }),
    whole: (peg) => range(0, n).map((r) => [r, peg]).filter(([r]) => pegs[peg][n - 1 - r]),
  }
}

export default {
  rank: 81,
  title: 'Move a tower of disks',
  known: ['Tower of Hanoi'],
  also: ['towers of Hanoi', 'Hanoi puzzle'],
  level: 'easy',
  tags: ['recursion', 'divide and conquer', 'stack'],
  topics: ['divide-conquer', 'stacks'],
  about: 'List the fewest moves that bring a tower of disks to another peg, never a larger disk on a smaller one.',

  task: [
    'A wooden toy has three pegs, numbered 0, 1 and 2. On peg 0 there are `n` disks, the largest at the bottom and the smallest on top. The whole tower should end up on peg 2.',
    'One move takes the top disk of a peg and puts it onto another peg. A disk may never lie on a smaller one. Return the moves in their order, each as a pair: the peg it comes from and the peg it goes to. Use as few moves as possible. There is only one such list.',
  ],
  call: {
    name: 'moveTower',
    takes: { n: { type: 'int', label: 'Number of disks', min: 1, max: 12, most: 4 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { n: 3 }, out: [[0, 2], [0, 1], [2, 1], [0, 2], [1, 0], [1, 2], [0, 2]], why: 'Three moves bring the two small disks to peg 1. Then the largest one goes to peg 2, and three more moves bring the small ones onto it.' },
    { in: { n: 2 }, out: [[0, 1], [0, 2], [1, 2]], why: 'The small disk waits on peg 1 while the large one is moved.' },
    { in: { n: 1 }, out: [[0, 2]], why: 'A single disk goes straight to peg 2.' },
  ],
  limits: [
    { is: '1 to 12 disks', so: 'Each disk more doubles the moves and adds one. 12 disks take 4,095 moves, 20 would take over a million.' },
  ],
  hints: [
    'Look at the largest disk. Where do all the others have to be at the moment it is moved?',
    'Suppose you already knew how to move a tower with one disk less, from any peg to any other. How would you use that?',
    'If you go from peg `from` to peg `to`, the third peg has the number `3 - from - to`.',
  ],
  asks: {
    views: { pegs: PEGS },
    *steps({ n }) {
      const { pegs, move, draw, whole } = table(n)
      yield { say: 'Three disks lie on peg 0. Disk 1 is the smallest, disk 3 the largest.', pegs: draw({ now: whole(0) }) }
      const one = move(0, 2)
      yield { say: 'A move takes the top disk of a peg to another peg. This one is written as [0, 2].', pegs: draw({ now: [one.b] }, [[one.a, one.b]]) }
      const two = move(0, 2)
      yield { say: 'This is not allowed: disk 2 would lie on disk 1, which is smaller.', pegs: draw({ bad: [two.b, one.b] }, [[two.a, two.b]]) }
      pegs[0] = []; pegs[2] = [3, 2, 1]
      yield { say: 'In the end the whole tower stands on peg 2. For 3 disks that takes at least 7 moves.', pegs: draw({ good: whole(2) }) }
    },
  },
  hidden: [
    { name: 'Four disks, 15 moves', in: { n: 4 }, breaks: 'Code that sends the smallest disk the same way round for every n.', catches: ['Always parks the smaller tower on peg 1', 'Puts all small disks on peg 1, one after the other', 'Forgets to bring the smaller tower back on top', 'Sends the smallest disk the same way round for every n'] },
    { name: 'Five disks, 31 moves', in: { n: 5 }, breaks: 'Code that always parks the smaller tower on peg 1.', catches: ['Always parks the smaller tower on peg 1', 'Puts all small disks on peg 1, one after the other', 'Forgets to bring the smaller tower back on top'] },
    { name: 'Six disks, 63 moves', in: { n: 6 }, breaks: 'Code that puts all small disks on peg 1, one after the other.', catches: ['Always parks the smaller tower on peg 1', 'Puts all small disks on peg 1, one after the other', 'Forgets to bring the smaller tower back on top', 'Sends the smallest disk the same way round for every n'] },
    { name: 'Eight disks, 255 moves', in: { n: 8 }, breaks: 'Code that forgets to bring the smaller tower back on top.', catches: ['Always parks the smaller tower on peg 1', 'Puts all small disks on peg 1, one after the other', 'Forgets to bring the smaller tower back on top', 'Sends the smallest disk the same way round for every n'] },
    { name: 'Eleven disks, 2,047 moves', in: { n: 11 }, breaks: 'Code that always parks the smaller tower on peg 1.', catches: ['Always parks the smaller tower on peg 1', 'Puts all small disks on peg 1, one after the other', 'Forgets to bring the smaller tower back on top'] },
    { name: 'Twelve disks, 4,095 moves', in: { n: 12 }, breaks: 'Code that sends the smallest disk the same way round for every n.', catches: ['Always parks the smaller tower on peg 1', 'Puts all small disks on peg 1, one after the other', 'Forgets to bring the smaller tower back on top', 'Sends the smallest disk the same way round for every n'] },
  ],
  random: (r) => ({ n: r.int(1, 4) }),

  approaches: [
    {
      id: 'smaller-tower-first',
      name: 'Move the smaller tower out of the way',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'A tower of n disks takes twice the moves of n − 1 disks and one more. That is 1, 3, 7, 15 … and in general 2ⁿ − 1. No way can be faster, since each move has to be written down. At most n calls are open at the same time.',
      idea: [
        'The largest disk can only be moved when nothing lies on it and the goal is free. So all smaller disks have to be on the third peg at that moment.',
        'That gives three parts: bring the smaller tower to the third peg, move the largest disk, bring the smaller tower onto it. Moving the smaller tower is the same problem with one disk less, so the function calls itself.',
      ],
      right: 'The largest disk has to move at least once, and then the others must stand on the third peg. So the smaller tower has to be moved twice in any case, and the largest disk once. This plan does exactly that and nothing more. A larger disk under the tower never disturbs, because every disk may lie on it.',
      use: 'The usual answer, and a good example of thinking in smaller problems: you do not follow the single moves, you trust the call for one disk less.',
      views: { pegs: PEGS, open: { type: 'stack', label: 'open calls (disks: from→to)' } },
      *steps({ n }) {
        const { move, draw, whole } = table(n), open = [], moves = []
        const show = (at, say, tone, arrows) => ({ at, say, vars: { moves: moves.length }, pegs: draw(tone, arrows), open: { cells: [...open] } })
        function* go(k, from, to) {
          const third = 3 - from - to
          open.push(task(k, from, to))
          if (k > 1) {
            yield show('away', `Disk ${k} should go from peg ${from} to peg ${to}, but ${smaller(k)} ${k === 2 ? 'lies' : 'lie'} on it. Move ${k === 2 ? 'it' : 'them'} to peg ${third} first.`, { bad: whole(from).slice(0, k - 1), now: [whole(from)[k - 1]] })
            yield* go(k - 1, from, third)
          }
          const { a, b, under } = move(from, to)
          moves.push([from, to])
          yield show('move', `${k > 1 ? `Nothing lies on disk ${k} any more` : 'Disk 1 lies on top'}, and ${under ? `disk ${under} on peg ${to} is larger` : `peg ${to} is empty`}. Move ${k > 1 ? 'disk ' + k : 'it'} from peg ${from} to peg ${to}.`, { now: [b] }, [[a, b]])
          if (k > 1) {
            yield show('onto', `Disk ${k} is in its place. Now bring ${smaller(k)} from peg ${third} onto it.`, { good: [b], pair: whole(third).slice(0, k - 1) })
            yield* go(k - 1, third, to)
          }
          open.pop()
        }
        yield* go(n, 0, 2)
        yield show('end', `The whole tower stands on peg 2, after ${moves.length} ${moves.length === 1 ? 'move' : 'moves'}.`, { good: whole(2) })
        return moves
      },
      code: {
        python: `
def move_tower(n):
    moves = []

    def move(disks, start, goal):
        if disks == 0:
            return
        via = 3 - start - goal
        move(disks - 1, start, via)                  #@ away
        moves.append([start, goal])                  #@ move
        move(disks - 1, via, goal)                   #@ onto

    move(n, 0, 2)
    return moves                                     #@ end
`,
        js: `
function moveTower(n) {
  const moves = [];

  function move(disks, from, to) {
    if (disks === 0) return;
    const via = 3 - from - to;
    move(disks - 1, from, via);                      //@ away
    moves.push([from, to]);                          //@ move
    move(disks - 1, via, to);                        //@ onto
  }

  move(n, 0, 2);
  return moves;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] moveTower(int n) {
    List<int[]> moves = new ArrayList<>();
    move(n, 0, 2, moves);
    return moves.toArray(new int[0][]);              //@ end
  }

  static void move(int disks, int from, int to, List<int[]> moves) {
    if (disks == 0) return;
    int via = 3 - from - to;
    move(disks - 1, from, via, moves);               //@ away
    moves.add(new int[]{from, to});                  //@ move
    move(disks - 1, via, to, moves);                 //@ onto
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void moveDisks(int disks, int from, int to, vector<vector<int>>& moves) {
  if (disks == 0) return;
  int via = 3 - from - to;
  moveDisks(disks - 1, from, via, moves);            //@ away
  moves.push_back({from, to});                       //@ move
  moveDisks(disks - 1, via, to, moves);              //@ onto
}

vector<vector<int>> moveTower(int n) {
  vector<vector<int>> moves;
  moveDisks(n, 0, 2, moves);
  return moves;                                      //@ end
}
`,
      },
    },
    {
      id: 'stack-of-tasks',
      name: 'Keep a stack of tasks',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Every task is put on the stack once and taken off once. There are 2ⁿ − 1 tasks with a single disk and fewer larger ones. At most 2n − 1 tasks wait at the same time.',
      idea: [
        'A task says: move so many disks from this peg to that one. Put the whole task on a stack.',
        'Take the top task off. If it is about a single disk, write down the move. Otherwise split it into three smaller tasks and put them back, the one that comes first on top.',
      ],
      right: 'The three parts together do the same as the task they come from, and the stack hands them out in the right order. What lies below has to wait until everything above it is done. That is also what the computer does with the open calls of a recursion.',
      use: 'When you want to stop after some moves and go on later, for instance to show one move per click. The stack keeps what is left to do.',
      views: { pegs: PEGS, tasks: { type: 'grid', label: 'the stack of tasks, the next one on top' } },
      *steps({ n }) {
        const { move, draw, whole } = table(n), tasks = [[n, 0, 2]], moves = []
        const show = (at, say, tone, arrows, fresh = 0) => ({ at, say, vars: { moves: moves.length }, pegs: draw(tone, arrows), tasks: { rows: [...tasks].reverse(), top: ['disks', 'from', 'to'], tone: { now: range(0, fresh).flatMap((r) => [[r, 0], [r, 1], [r, 2]]) } } })
        yield show('begin', `The whole task goes onto the stack: ${n === 1 ? '1 disk' : `${n} disks`} from peg 0 to peg 2.`, { now: whole(0) }, [], 1)
        while (tasks.length) {
          const [k, from, to] = tasks.pop()
          if (k === 1) {
            const { a, b, disk } = move(from, to)
            moves.push([from, to])
            yield show('move', `Take the top task off: one disk from peg ${from} to peg ${to}. On top of peg ${from} lies disk ${disk}, so that one moves.`, { now: [b] }, [[a, b]])
            continue
          }
          const third = 3 - from - to
          tasks.push([k - 1, third, to], [1, from, to], [k - 1, from, third])
          yield show('split', `${k} disks from peg ${from} to peg ${to} are too many for one move. Split the task: ${smaller(k)} to peg ${third}, disk ${k} to peg ${to}, then ${smaller(k)} onto it.`, { pair: whole(from).slice(0, k - 1), now: [whole(from)[k - 1]] }, [], 3)
        }
        yield show('end', `No task is left. The tower stands on peg 2 after ${moves.length} ${moves.length === 1 ? 'move' : 'moves'}.`, { good: whole(2) })
        return moves
      },
      code: {
        python: `
def move_tower(n):
    moves = []
    todo = [(n, 0, 2)]                               #@ begin
    while todo:
        disks, start, goal = todo.pop()
        if disks == 1:
            moves.append([start, goal])              #@ move
            continue
        via, less = 3 - start - goal, disks - 1
        todo.append((less, via, goal))               #@ split
        todo.append((1, start, goal))                #@ split
        todo.append((less, start, via))              #@ split
    return moves                                     #@ end
`,
        js: `
function moveTower(n) {
  const moves = [];
  const todo = [[n, 0, 2]];                          //@ begin
  while (todo.length > 0) {
    const [disks, from, to] = todo.pop();
    if (disks === 1) {
      moves.push([from, to]);                        //@ move
      continue;
    }
    const via = 3 - from - to, less = disks - 1;
    todo.push([less, via, to]);                      //@ split
    todo.push([1, from, to]);                        //@ split
    todo.push([less, from, via]);                    //@ split
  }
  return moves;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] moveTower(int n) {
    List<int[]> moves = new ArrayList<>();
    Deque<int[]> todo = new ArrayDeque<>();
    todo.push(new int[]{n, 0, 2});                   //@ begin
    while (!todo.isEmpty()) {
      int[] task = todo.pop();
      int disks = task[0], from = task[1], to = task[2];
      if (disks == 1) {
        moves.add(new int[]{from, to});              //@ move
        continue;
      }
      int via = 3 - from - to, less = disks - 1;
      todo.push(new int[]{less, via, to});           //@ split
      todo.push(new int[]{1, from, to});             //@ split
      todo.push(new int[]{less, from, via});         //@ split
    }
    return moves.toArray(new int[0][]);              //@ end
  }
}
`,
        cpp: `
#include <array>
#include <vector>
using namespace std;

vector<vector<int>> moveTower(int n) {
  vector<vector<int>> moves;
  vector<array<int, 3>> todo = {{n, 0, 2}};          //@ begin
  while (!todo.empty()) {
    auto [disks, from, to] = todo.back();
    todo.pop_back();
    if (disks == 1) {
      moves.push_back({from, to});                   //@ move
      continue;
    }
    int via = 3 - from - to, less = disks - 1;
    todo.push_back({less, via, to});                 //@ split
    todo.push_back({1, from, to});                   //@ split
    todo.push_back({less, from, via});               //@ split
  }
  return moves;                                      //@ end
}
`,
      },
    },
    {
      id: 'smallest-goes-round',
      name: 'Send the smallest disk round and round',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'One step for each of the 2ⁿ − 1 moves, and the three pegs with their n disks in memory. Nothing has to be planned ahead.',
      idea: [
        'Every second move, beginning with the first, takes the smallest disk one peg further, always in the same direction. With an odd number of disks it goes 0, 2, 1, 0 and so on, with an even number 0, 1, 2, 0.',
        'In the moves between, the smallest disk stays where it is. Then only one other move is allowed: of the top disks on the other two pegs, the smaller one goes onto the larger one, or onto the empty peg.',
      ],
      right: 'Moving the smallest disk twice in a row would be a waste, one move does the same. Moving another disk twice in a row would only take it back. So the two kinds of moves take turns. For the direction, look at one disk: it goes to peg 2. Each disk more changes the goal of the tower above it, and so it turns the direction around.',
      use: 'When you do the puzzle by hand: the rule fits in one sentence, and you need not remember any open tasks.',
      views: { pegs: PEGS },
      *steps({ n }) {
        const { top, move, draw, whole } = table(n), moves = [], step = n % 2 ? 2 : 1
        const show = (at, say, tone, arrows) => ({ at, say, vars: { move: moves.length, small }, pegs: draw(tone, arrows) })
        let small = 0
        yield show('way', `${n} is ${n % 2 ? 'odd' : 'even'}, so disk 1 goes round over the pegs ${n % 2 ? '0, 2, 1' : '0, 1, 2'} and back to 0.`, { now: whole(0).slice(0, 1) })
        while (moves.length < 2 ** n - 1) {
          let from = small, to = (small + step) % 3, say
          const round = moves.length % 2 === 0
          if (round) { small = to; say = `Move ${moves.length + 1} is for disk 1. Its next peg on the round is ${to}.` } else {
            const p = (small + 1) % 3, q = (small + 2) % 3
            const first = !top(q) || (top(p) && top(p) < top(q))
            from = first ? p : q; to = first ? q : p
            say = `Move ${moves.length + 1}: disk 1 stays. ${top(to) ? `Disk ${top(from)} is smaller than disk ${top(to)}, so it goes from peg ${from} onto it.` : `Peg ${to} is empty, so disk ${top(from)} goes there from peg ${from}.`}`
          }
          const { a, b } = move(from, to)
          moves.push([from, to])
          yield show(round ? 'small' : 'other', say, { [round ? 'now' : 'pair']: [b] }, [[a, b]])
        }
        yield show('end', `That was move ${moves.length}, the last one. The tower stands on peg 2.`, { good: whole(2) })
        return moves
      },
      code: {
        python: `
def move_tower(n):
    pegs = [list(range(n, 0, -1)), [], []]

    def top(peg):
        return pegs[peg][-1] if pegs[peg] else n + 1

    step = 2 if n % 2 == 1 else 1                    #@ way
    small = 0
    moves = []
    for number in range(1, 2 ** n):
        start, goal = small, (small + step) % 3
        if number % 2 == 1:
            small = goal                             #@ small
        else:
            start, goal = (small + 1) % 3, (small + 2) % 3
            if top(goal) < top(start):               #@ other
                start, goal = goal, start
        pegs[goal].append(pegs[start].pop())         #@ small other
        moves.append([start, goal])
    return moves                                     #@ end
`,
        js: `
function moveTower(n) {
  const pegs = [[], [], []];
  for (let disk = n; disk > 0; disk--) pegs[0].push(disk);
  const top = (peg) => pegs[peg][pegs[peg].length - 1] ?? n + 1;
  const step = n % 2 === 1 ? 2 : 1;                  //@ way
  let small = 0;
  const moves = [];
  for (let number = 1; number < 2 ** n; number++) {
    let from = small, to = (small + step) % 3;
    if (number % 2 === 1) {
      small = to;                                    //@ small
    } else {
      from = (small + 1) % 3;
      to = (small + 2) % 3;
      if (top(to) < top(from)) [from, to] = [to, from];   //@ other
    }
    pegs[to].push(pegs[from].pop());                 //@ small other
    moves.push([from, to]);
  }
  return moves;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] moveTower(int n) {
    List<Deque<Integer>> pegs = new ArrayList<>();
    for (int peg = 0; peg < 3; peg++) pegs.add(new ArrayDeque<>());
    for (int disk = n; disk > 0; disk--) pegs.get(0).push(disk);
    int step = n % 2 == 1 ? 2 : 1;                   //@ way
    int small = 0;
    int[][] moves = new int[(1 << n) - 1][];
    for (int number = 1; number < 1 << n; number++) {
      int from = small, to = (small + step) % 3;
      if (number % 2 == 1) {
        small = to;                                  //@ small
      } else {
        from = (small + 1) % 3;
        to = (small + 2) % 3;
        if (top(pegs.get(to), n) < top(pegs.get(from), n)) {   //@ other
          int other = from;
          from = to;
          to = other;
        }
      }
      pegs.get(to).push(pegs.get(from).pop());       //@ small other
      moves[number - 1] = new int[]{from, to};
    }
    return moves;                                    //@ end
  }

  static int top(Deque<Integer> peg, int n) {
    return peg.isEmpty() ? n + 1 : peg.peek();
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> moveTower(int n) {
  vector<vector<int>> pegs(3), moves;
  for (int disk = n; disk > 0; disk--) pegs[0].push_back(disk);
  auto top = [&](int peg) { return pegs[peg].empty() ? n + 1 : pegs[peg].back(); };
  int step = n % 2 == 1 ? 2 : 1;                     //@ way
  int small = 0;
  for (int number = 1; number < 1 << n; number++) {
    int from = small, to = (small + step) % 3;
    if (number % 2 == 1) {
      small = to;                                    //@ small
    } else {
      from = (small + 1) % 3;
      to = (small + 2) % 3;
      if (top(to) < top(from)) swap(from, to);       //@ other
    }
    pegs[to].push_back(pegs[from].back());           //@ small other
    pegs[from].pop_back();
    moves.push_back({from, to});
  }
  return moves;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always parks the smaller tower on peg 1',
      js: `
function moveTower(n) {
  const moves = [];
  const move = (disks, from, to) => {
    if (disks === 0) return;
    move(disks - 1, from, 1);
    moves.push([from, to]);
    move(disks - 1, 1, to);
  };
  move(n, 0, 2);
  return moves;
}
`,
    },
    {
      name: 'Puts all small disks on peg 1, one after the other',
      js: `
function moveTower(n) {
  const moves = [];
  for (let i = 1; i < n; i++) moves.push([0, 1]);
  moves.push([0, 2]);
  for (let i = 1; i < n; i++) moves.push([1, 2]);
  return moves;
}
`,
    },
    {
      name: 'Forgets to bring the smaller tower back on top',
      js: `
function moveTower(n) {
  const moves = [];
  const move = (disks, from, to) => {
    if (disks === 0) return;
    move(disks - 1, from, 3 - from - to);
    moves.push([from, to]);
  };
  move(n, 0, 2);
  return moves;
}
`,
    },
    {
      name: 'Sends the smallest disk the same way round for every n',
      js: `
function moveTower(n) {
  const pegs = [[], [], []], moves = [];
  for (let disk = n; disk > 0; disk--) pegs[0].push(disk);
  const top = (peg) => pegs[peg][pegs[peg].length - 1] ?? n + 1;
  let small = 0;
  for (let number = 1; number < 2 ** n; number++) {
    let from = small, to = (small + 2) % 3;
    if (number % 2) small = to;
    else {
      from = (small + 1) % 3;
      to = (small + 2) % 3;
      if (top(to) < top(from)) [from, to] = [to, from];
    }
    pegs[to].push(pegs[from].pop());
    moves.push([from, to]);
  }
  return moves;
}
`,
    },
  ],
  mistakes: [
    { title: 'Using the same third peg every time', text: 'The third peg depends on the task. For the whole tower it is peg 1. For the two small disks, which go from 0 to 1, it is peg 2. With one or two disks nobody notices.', wrong: 'Always parks the smaller tower on peg 1', shows: { n: 3 } },
    { title: 'Forgetting that sizes count', text: 'Two disks cannot be put on peg 1 one after the other: the second one is larger and would lie on the first. The smaller tower has to be moved by the same rules as the whole one.', wrong: 'Puts all small disks on peg 1, one after the other', shows: { n: 3 } },
    { title: 'Stopping after the largest disk', text: 'When the largest disk is in its place, the work is only half done. The smaller tower still stands on the third peg and has to be moved a second time.', wrong: 'Forgets to bring the smaller tower back on top', shows: { n: 2 } },
    { title: 'The wrong way round', text: 'If the smallest disk goes to peg 2 first, the tower ends on peg 2 only for an odd number of disks. For an even number it ends on peg 1.', wrong: 'Sends the smallest disk the same way round for every n', shows: { n: 2 } },
  ],
  questions: [
    { q: 'Why are 2ⁿ − 1 moves the fewest?', a: 'Before the largest disk can move, all others must be on one peg, and afterwards they have to be moved once more. So n disks need at least twice the moves for n − 1 disks, and one more. The plan needs exactly that.' },
    { q: 'How long would 64 disks take?', a: 'About 18 trillion times a million moves. With one move each second that is more than 580 billion years. That is why this puzzle is often used to show how fast doubling grows.' },
    { q: 'Can I compute one single move without the ones before it?', a: 'Yes. In move number m, the disk is given by the lowest one in the binary form of m: disk 1 for odd numbers, disk 2 for 2, 6, 10 and so on, disk 3 for 4, 12, 20. Each disk goes round in one direction: the largest one 0, 2, 1, the next smaller one 0, 1, 2, then 0, 2, 1 again and so on. So its peg follows from how often it has moved already.' },
    { q: 'What changes with a fourth peg?', a: 'It takes far fewer moves, because part of the tower can wait on the additional peg. How to share the disks best is a much harder question than with three pegs.' },
  ],
  related: ['all-selections-of-a-list', 'all-valid-rows-of-brackets'],
}
