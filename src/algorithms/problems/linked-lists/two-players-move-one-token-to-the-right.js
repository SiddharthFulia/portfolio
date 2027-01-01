const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pairsOf = (n) => (n === 1 ? '1 pair' : `${n} pairs`)

/** For a short row: the closest and the second closest number further right, as places, or undefined. */
const picksOf = (v, place) => range(place + 1, v.length).sort((a, b) => Math.abs(v[a] - v[place]) - Math.abs(v[b] - v[place]) || v[a] - v[b]).slice(0, 2)
const inWords = (v, place) => {
  const [a, b] = picksOf(v, place), away = (x) => Math.abs(v[x] - v[place])
  if (a === undefined) return 'Nothing stands further right.'
  if (b === undefined) return `Only ${v[a]} stands further right, so there is no second closest.`
  return away(a) === away(b) ? `${v[a]} and ${v[b]} are both ${away(a)} away, and the smaller one counts as closer.` : `Closest is ${v[a]} (${away(a)} away), then ${v[b]} (${away(b)}).`
}
const rowOf = (v) => (place, tone = {}, name = 'token') => ({ cells: v, at: place === undefined ? {} : { [name]: place }, tone })
const result = (answers) => `All games are over. Return ${answers.map(([a, b]) => `${a} and ${b}`).join(', then ')}.`

/** The fast way in short, with one part changed: the wrong answers are made of it. */
const playing = ({ tie = '<=', direct = false, roles = '[second, near]', only = '', alone = true, fits = '<=' }) => `
function howFar(numbers, games) {
  const n = numbers.length, far = 1e10, v = [...numbers, -far, far], near = [], second = [];
  const chain = [n, ...numbers.map((_, i) => i).sort((a, b) => v[a] - v[b]), n + 1];
  const before = Array(n + 2).fill(n), after = Array(n + 2).fill(n + 1);
  for (let i = 0; i <= n; i++) { after[chain[i]] = chain[i + 1]; before[chain[i + 1]] = chain[i]; }
  for (let place = 0; place < n; place++) {
    let low = before[place], high = after[place];
    for (const pick of [near, second]) {
      if (v[place] - v[low] ${tie} v[high] - v[place]) { pick[place] = low; low = ${direct ? 'n' : 'before[low]'}; }
      else { pick[place] = high; high = ${direct ? 'n + 1' : 'after[high]'}; }
    }
    ${only}
    after[before[place]] = after[place]; before[after[place]] = before[place];
  }
  const [one, two] = ${roles}, lone = Array(n + 1).fill(far);
  let to = Array(n + 1).fill(n), first = Array(n + 1).fill(far), other = Array(n + 1).fill(0);
  for (let place = 0; place < n; place++) {
    const middle = one[place], end = middle < n ? two[middle] : n;
    if (middle < n) lone[place] = Math.abs(v[middle] - v[place]);
    if (end < n) { to[place] = end; first[place] = lone[place]; other[place] = Math.abs(v[end] - v[middle]); }
  }
  const levels = [[to, first, other]];
  for (let pairs = 2; pairs <= n / 2; pairs *= 2) {
    const [t, f, o] = levels[0];
    levels.unshift([t.map((x) => t[x]), f.map((x, i) => x + f[t[i]]), o.map((x, i) => x + o[t[i]])]);
  }
  return games.map(([place, rest]) => {
    let a = 0, b = 0;
    for (const [t, f, o] of levels) {
      if (f[place] + o[place] ${fits} rest) { a += f[place]; b += o[place]; rest -= f[place] + o[place]; place = t[place]; }
    }
    ${alone ? `if (lone[place] ${fits} rest) a += lone[place];` : ''}
    return [a, b];
  });
}
`

export default {
  rank: 9031,
  title: 'Two players move one token to the right',
  also: ['alternating jumps nearest and second nearest', 'binary lifting on pairs of jumps', 'nearest value to the right with a linked list', 'two players with two rules'],
  level: 'very hard',
  sections: ['tree-techniques', 'offline-methods'],
  parts: { 'linked-lists': 'neighbours-that-change', 'tree-techniques': 'ancestors', 'offline-methods': 'offline-queries' },
  tags: ['linked list', 'binary lifting', 'sorting', 'tree', 'offline queries'],
  topics: ['linked-lists', 'sorting'],
  about: 'Two players move one token in turn and choose by different rules. Tell for many games how far each of them moves it.',

  task: [
    'A token lies on one of many different `numbers` in a row. Two players move it in turn, always to a number further right. The length of a move is the difference of the two numbers, so from 17 to 12 it is 5.',
    'The first player has to take the number whose value is the **second closest** to the one under the token. The second player has to take the **closest**. If two are equally close, the smaller number counts as closer.',
    'Each game `[start, limit]` begins at place `start`, counted from 0, with the first player. All its moves together may be at most `limit` long. It ends when no such number is left or the next move would go beyond the limit. Return for each game how far the first and how far the second player has moved the token.',
  ],
  call: {
    name: 'howFar',
    takes: {
      numbers: { type: 'int[]', label: 'Numbers from left to right', min: 1, max: 1000000000, least: 1, upTo: 60000, most: 8 },
      games: { type: 'int[][]', label: 'Games (start, limit)', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 4 },
    },
    gives: 'int[][]',
    valid({ numbers, games }) {
      if (new Set(numbers).size < numbers.length) return 'No two numbers in the row may be equal.'
      if (!games.every((game) => game.length === 2 && game[0] < numbers.length)) return 'A game needs two numbers: a place that exists, and its limit.'
    },
  },
  examples: [
    { in: { numbers: [17, 12, 15, 16, 9, 6, 30], games: [[0, 40], [1, 14], [5, 50]] }, out: [[12, 25], [13, 1], [0, 0]], why: 'Game 1 goes 17, 15, 16, 6, 30, with moves of 2, 1, 10 and 24. Game 2 goes 12, 15, 16, 6 and just reaches its limit. In game 3 only one number stands further right, so there is no second closest.' },
    { in: { numbers: [10, 12, 8], games: [[0, 9]] }, out: [[2, 4]], why: '12 and 8 are both 2 away from 10. The smaller one counts as closer, so the second closest is 12. From there only 8 is left, 4 away.' },
  ],
  limits: [
    { is: '1 to 60,000 numbers', so: 'Comparing every number with all the others to its right takes 1.8 billion steps.' },
    { is: '1 to 50,000 games', so: 'One game can have 40,000 moves. Playing each of them move by move is billions of steps again.' },
    { is: 'Numbers from 1 to 1,000,000,000, limits from 0 to 1,000,000,000', so: 'No table with one cell for each value or each length. And mind the ends: 0 is close to a 1 in the row.' },
  ],
  hints: [
    'Where each player goes from a number does not depend on the game. Find both goals for each number first. Where do the closest values stand if you sort the numbers?',
    'Chain the sorted numbers, and take them out from left to right. Then only numbers further right are left in the chain, and the two closest are among four neighbours.',
    'The rule changes with every move, but not with every second one. Make one arrow out of two moves. What do you get if you put two such arrows together, and two of those?',
  ],
  asks: {
    views: { row: { type: 'row', label: 'numbers from left to right', bars: true } },
    *steps({ numbers }) {
      const row = rowOf(numbers)
      yield { say: 'Seven numbers in a row. The token starts on the very first one, and the limit is 40.', row: row(0, { now: [0] }) }
      yield { say: 'Closest to 17 is 16, second closest is 15. The first player takes the second closest, a move of 2.', row: row(2, { kept: [0], now: [2], pair: [3] }) }
      yield { say: 'Now the second player. Closest to 15 is 16, a move of 1.', row: row(3, { kept: [0, 2], now: [3] }) }
      yield { say: 'The first player again. 9 is closest to 16, so the token goes on to 6, a move of 10. Numbers further left do not count.', row: row(5, { kept: [0, 2, 3], now: [5], pair: [4], gone: [1] }) }
      yield { say: 'Only 30 is left for the second player: 24. After that nothing stands further right. The first one moved it 12 in all, the second one 25.', row: row(6, { kept: [0, 2, 3, 5], now: [6], gone: [1, 4] }) }
    },
  },
  hidden: [
    { name: 'A single number', in: { numbers: [5], games: [[0, 10]] }, breaks: 'Reading the two ends of the chain as if they were numbers of the row. Nobody can move here.' },
    { name: 'Two numbers', in: { numbers: [3, 8], games: [[0, 100]] }, breaks: 'Sending the first player to the only number that is left. There is a closest one, but no second closest.', catches: ['Takes the only number left as the second closest'] },
    { name: 'As far up as down', in: { numbers: [10, 12, 8, 11], games: [[0, 50]] }, breaks: 'A wrong choice when two are equally far. 11 is the closest to 10, then come 12 and 8, and the smaller one counts as closer.', catches: ['Takes the larger number when two are equally close'] },
    { name: 'Both on the same side', in: { numbers: [20, 19, 17, 30], games: [[0, 50]] }, breaks: 'Comparing only the two direct neighbours in the sorted chain. The closest to 20 is 19, and the second closest is 17 behind it, not 30.', catches: ['Compares only the two direct neighbours'] },
    { name: 'Just at the limit', in: { numbers: [5, 9, 2, 7, 1], games: [[0, 4], [0, 3]] }, breaks: 'Stopping before a move that just reaches the limit. Both games use up all of it, and that is allowed.', catches: ['Forbids a move that just reaches the limit'] },
    { name: 'Room for half a pair', in: { numbers: [20, 19, 17, 30], games: [[0, 10]] }, breaks: 'Moving only in pairs. The first move has length 3, the second would have 13, so the first player moves alone.', catches: ['Moves only in full pairs'] },
    { name: 'A limit of zero', in: { numbers: [4, 6, 9], games: [[0, 0], [1, 0]] }, breaks: 'Moving first and looking at the limit afterwards.' },
    { name: 'From the smallest to the largest', in: { numbers: [1, 500000000, 1000000000], games: [[0, 1000000000]] }, breaks: 'A chain whose lower end has the value 0. That would be closer to 1 than any number of the row.' },
    { name: 'Largest size, one long way down', size: 60000, make: (r, n) => ({ numbers: range(0, n).map((i) => 16000 * (n - i)), games: r.list(Math.min(n, 50000), () => [r.int(0, Math.min(n - 1, 100)), r.int(900000000, 1000000000)]) }), breaks: 'Playing every game move by move. Each of the 50,000 games has about 40,000 moves.', catches: ['play-it', 'Lets the second player begin'] },
    { name: 'Largest size, closing in', size: 60000, make: 'worst', breaks: 'Taking one smaller and one larger number for granted. Large and small ones take turns, and both closest ones always lie on the same side.', catches: ['play-it', 'Compares only the two direct neighbours'] },
    { name: 'Largest size, by chance', size: 60000, make: 'random', breaks: 'Comparing each number with all the others to its right: 1.8 billion steps before the first game begins.', catches: ['play-it', 'Lets the second player begin', 'Compares only the two direct neighbours', 'Moves only in full pairs'] },
  ],
  random(r, n = r.int(1, 8)) {
    const small = n <= 8, width = small ? 2 : Math.floor(1000000000 / n)
    const numbers = r.shuffle(range(0, n)).map((x) => x * width + r.int(1, width))
    return { numbers, games: r.list(small ? r.int(1, 4) : Math.min(n, 50000), () => [r.int(0, n - 1), r.int(0, small ? 25 : 1000000000)]) }
  },
  worst: (n) => ({ numbers: range(0, n).map((i) => (i % 2 ? 1 + 12000 * ((i - 1) / 2) : 1000000000 - 12000 * (i / 2))), games: range(0, Math.min(n, 50000)).map((i) => [i % 50, 1000000000 - i]) }),

  approaches: [
    {
      id: 'play-it',
      name: 'Compare all numbers, play every game',
      time: 'O(n² + n · q)', space: 'O(n)', growth: false,
      cost: '`n` is the length of the row, `q` the number of games. Finding both goals compares each number with all to its right, 1.8 billion pairs. Then a single game can visit more than half of the row.',
      idea: 'Both goals of a number are always the same, whichever game comes by. So find them once: look at all numbers further right and keep the two with the smallest difference. Then play each game as it is told: the two players take turns, and it ends when a goal is missing or lies beyond the limit.',
      right: 'The order of the numbers by difference, and by value when two differences are equal, is exactly the rule of the task. The first two in this order are the closest and the second closest. The games follow the task move by move, so nothing can be missed.',
      use: 'For rows of up to a few thousand numbers, and to check the faster ways.',
      views: { row: { type: 'row', label: 'numbers from left to right', bars: true } },
      *steps({ numbers: v, games }) {
        const n = v.length, row = rowOf(v), answers = []
        yield { at: 'begin', say: 'Find for each number the closest one further right and the second closest.', vars: {}, row: row() }
        for (let place = 0; place < n; place++) {
          const [a, b] = picksOf(v, place)
          yield { at: 'look', say: `From ${v[place]}: ${inWords(v, place)}`, vars: {}, row: row(place, { gone: range(0, place), now: [place], ...(a === undefined ? {} : { pair: [a] }), ...(b === undefined ? {} : { good: [b] }) }, 'place') }
        }
        for (const [i, [start, limit]] of games.entries()) {
          let place = start, rest = limit, turn = 0, fresh = true
          const moved = [0, 0], seen = []
          for (;;) {
            const goal = picksOf(v, place)[1 - turn], who = turn ? 'The second player' : 'The first player'
            const cost = goal === undefined ? 0 : Math.abs(v[goal] - v[place]), at = fresh ? ['start', 'goal'] : ['goal'], head = fresh ? `Game ${i + 1} from ${v[place]}, limit ${rest}. ` : ''
            fresh = false
            if (goal === undefined || cost > rest) {
              answers.push(moved)
              yield { at: [...at, 'stop'], say: `${head}${who} ${goal === undefined ? 'has no goal' : `would need ${cost} for ${v[goal]}, ${rest ? `and only ${rest} is left` : 'but nothing is left'}`}. Moved: ${moved[0]} and ${moved[1]}.`, vars: { rest }, row: row(place, { kept: seen, now: [place], ...(goal === undefined ? {} : { bad: [goal] }) }) }
              break
            }
            rest -= cost
            moved[turn] += cost
            seen.push(place)
            yield { at: [...at, 'move'], say: `${head}${who} goes from ${v[place]} to ${v[goal]}, a move of ${cost}.`, vars: { rest }, row: row(goal, { kept: [...seen], now: [goal] }) }
            place = goal
            turn = 1 - turn
          }
        }
        yield { at: 'end', say: result(answers), vars: {}, row: row() }
        return answers
      },
      code: {
        python: `
def how_far(numbers, games):
    n = len(numbers)
    near, second = [None] * n, [None] * n              #@ begin

    def key(place, other):
        return abs(numbers[other] - numbers[place]), numbers[other]

    for place in range(n):                             #@ look
        for other in range(place + 1, n):              #@ look
            if near[place] is None or key(place, other) < key(place, near[place]):
                near[place], second[place] = other, near[place]
            elif second[place] is None or key(place, other) < key(place, second[place]):
                second[place] = other

    answers = []
    for place, rest in games:                          #@ start
        moved, turn = [0, 0], 0                        #@ start
        while True:
            goal = near[place] if turn else second[place]   #@ goal
            if goal is None or abs(numbers[goal] - numbers[place]) > rest:   #@ goal
                break                                  #@ stop
            cost = abs(numbers[goal] - numbers[place])   #@ move
            moved[turn] += cost                        #@ move
            rest -= cost                               #@ move
            place, turn = goal, 1 - turn               #@ move
        answers.append(moved)                          #@ stop
    return answers                                     #@ end
`,
        js: `
function howFar(numbers, games) {
  const n = numbers.length, away = (a, b) => Math.abs(numbers[a] - numbers[b]);
  const near = Array(n).fill(-1), second = Array(n).fill(-1);   //@ begin
  function closer(place, a, b) {
    if (b < 0) return true;
    const x = away(place, a), y = away(place, b);
    return x < y || (x === y && numbers[a] < numbers[b]);
  }
  for (let place = 0; place < n; place++) {            //@ look
    for (let other = place + 1; other < n; other++) {   //@ look
      if (closer(place, other, near[place])) {
        second[place] = near[place];
        near[place] = other;
      } else if (closer(place, other, second[place])) {
        second[place] = other;
      }
    }
  }
  const answers = [];
  for (const [start, limit] of games) {                //@ start
    let place = start, rest = limit, turn = 0;         //@ start
    const moved = [0, 0];                              //@ start
    for (;;) {
      const goal = turn ? near[place] : second[place];   //@ goal
      if (goal < 0 || away(place, goal) > rest) break;   //@ goal
      moved[turn] += away(place, goal);                //@ move
      rest -= away(place, goal);                       //@ move
      place = goal;                                    //@ move
      turn = 1 - turn;                                 //@ move
    }
    answers.push(moved);                               //@ stop
  }
  return answers;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean closer(int[] numbers, int place, int a, int b) {
    if (b < 0) return true;
    int x = Math.abs(numbers[a] - numbers[place]);
    int y = Math.abs(numbers[b] - numbers[place]);
    return x < y || (x == y && numbers[a] < numbers[b]);
  }

  static int[][] howFar(int[] numbers, int[][] games) {
    int n = numbers.length;
    int[] near = new int[n], second = new int[n];      //@ begin
    Arrays.fill(near, -1);                             //@ begin
    Arrays.fill(second, -1);                           //@ begin
    for (int place = 0; place < n; place++) {          //@ look
      for (int other = place + 1; other < n; other++) {   //@ look
        if (closer(numbers, place, other, near[place])) {
          second[place] = near[place];
          near[place] = other;
        } else if (closer(numbers, place, other, second[place])) {
          second[place] = other;
        }
      }
    }
    int[][] answers = new int[games.length][2];
    for (int i = 0; i < games.length; i++) {           //@ start
      int place = games[i][0], rest = games[i][1], turn = 0;   //@ start
      while (true) {
        int goal = turn == 1 ? near[place] : second[place];   //@ goal
        if (goal < 0 || Math.abs(numbers[goal] - numbers[place]) > rest) break;   //@ goal
        int cost = Math.abs(numbers[goal] - numbers[place]);   //@ move
        answers[i][turn] += cost;                      //@ move
        rest -= cost;                                  //@ move
        place = goal;                                  //@ move
        turn = 1 - turn;                               //@ move
      }                                                //@ stop
    }
    return answers;                                    //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

bool closer(vector<int>& numbers, int place, int a, int b) {
  if (b < 0) return true;
  int x = abs(numbers[a] - numbers[place]), y = abs(numbers[b] - numbers[place]);
  return x < y || (x == y && numbers[a] < numbers[b]);
}

vector<vector<int>> howFar(vector<int>& numbers, vector<vector<int>>& games) {
  int n = numbers.size();
  vector<int> near(n, -1), second(n, -1);              //@ begin
  for (int place = 0; place < n; place++) {            //@ look
    for (int other = place + 1; other < n; other++) {   //@ look
      if (closer(numbers, place, other, near[place])) {
        second[place] = near[place];
        near[place] = other;
      } else if (closer(numbers, place, other, second[place])) {
        second[place] = other;
      }
    }
  }
  vector<vector<int>> answers;
  for (auto& game : games) {                           //@ start
    int place = game[0], rest = game[1], turn = 0;     //@ start
    vector<int> moved = {0, 0};                        //@ start
    while (true) {
      int goal = turn ? near[place] : second[place];   //@ goal
      if (goal < 0 || abs(numbers[goal] - numbers[place]) > rest) break;   //@ goal
      int cost = abs(numbers[goal] - numbers[place]);   //@ move
      moved[turn] += cost;                             //@ move
      rest -= cost;                                    //@ move
      place = goal;                                    //@ move
      turn = 1 - turn;                                 //@ move
    }
    answers.push_back(moved);                          //@ stop
  }
  return answers;                                      //@ end
}
`,
      },
    },
    {
      id: 'store-and-tree',
      name: 'Sorted store from the right, games in a tree',
      time: 'O((n + q) log n)', space: 'O(n + q)', growth: false,
      cost: 'With a balanced tree as the store. A sorted array is good enough for 60,000 numbers: finding a place takes 16 looks, and shifting the ones behind it goes fast. Each game then needs one halving search.',
      idea: [
        'Walk from right to left and put each number into a sorted store. When a number is due, the store holds all those further right, and the candidates stand two below and two above its place.',
        'Two moves in a row, first player and then second, lead from each number to exactly one other. Seen from the end of the row these arrows are a tree: every number hangs below the one its pair leads to.',
        'Walk down this tree and keep the way from the end to the present number, together with the length from each number on it to the end. These sums grow on the way down, so halving finds the furthest number a game reaches. At last the first player may move once more alone.',
      ],
      right: 'The way from a number to the end in the tree is the game without a limit. The length between two numbers on it is the difference of their sums. The further a game gets, the larger this difference, so the numbers it can reach are one piece at the near side, and halving finds its border. Games from the same number can share one visit, and their order does not matter, because each answer goes to its own place.',
      use: 'When all games are known from the start. It needs no table of doubled arrows, only two sums for each number.',
      views: { row: { type: 'row', label: 'numbers from left to right', bars: true }, store: { type: 'row', label: 'sorted store', index: false }, tree: { type: 'tree', label: 'pairs of moves, with the length to the end' } },
      *steps({ numbers: v, games }) {
        const n = v.length, row = rowOf(v), goals = v.map((_, place) => picksOf(v, place)), away = (a, b) => Math.abs(v[a] - v[b])
        let store = []
        const draw = (tone = {}) => ({ cells: store.map((t) => v[t]), ids: store.map((t) => `t${t}`), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.filter((t) => t !== undefined).map((t) => store.indexOf(t))])) })
        yield { at: 'begin', say: 'The store is empty. Begin at the right end of the row.', vars: {}, row: row(), store: draw(), tree: { cells: ['end'], kids: [[]] } }
        for (let place = n - 1; place >= 0; place--) {
          const [a, b] = goals[place]
          store = [...store, place].sort((x, y) => v[x] - v[y])
          yield { at: ['place', 'pick', 'put'], say: `Put ${v[place]} in. ${inWords(v, place)}`, vars: {}, row: row(place, { now: [place], gone: range(0, place) }, 'place'), store: draw({ now: [place], pair: [a], good: [b] }) }
        }
        const to = v.map((_, place) => { const middle = goals[place][1]; return middle === undefined ? undefined : goals[middle][0] })
        const first = Array(n).fill(0), total = Array(n).fill(0), kids = range(0, n + 1).map(() => [])
        for (let place = n - 1; place >= 0; place--) {
          const end = to[place], middle = goals[place][1]
          if (end !== undefined) {
            first[place] = first[end] + away(place, middle)
            total[place] = total[end] + away(place, middle) + away(middle, end)
          }
          kids[end === undefined ? 0 : end + 1].unshift(place + 1)
        }
        const notes = Object.fromEntries(total.map((x, place) => [place + 1, `${x}`]))
        const forest = (tone = {}) => ({ cells: ['end', ...v], kids, notes, tone })
        const arrow = range(0, n).find((t) => to[t] !== undefined)
        yield { at: 'tree', say: arrow === undefined ? 'From no number two moves in a row are possible, so all hang directly below the end.' : `Make one arrow of two moves: from ${v[arrow]} over ${v[goals[arrow][1]]} to ${v[to[arrow]]}. All arrows together are a tree.`, vars: {}, row: row(undefined, arrow === undefined ? {} : { now: [arrow], pair: [goals[arrow][1]], good: [to[arrow]] }), store: draw(), tree: forest(arrow === undefined ? {} : { now: [arrow + 1], good: [to[arrow] + 1] }) }
        const answers = [], order = []
        const visit = (place) => { order.push(place); for (const kid of [...kids[place + 1]].reverse()) visit(kid - 1) }
        for (const top of [...kids[0]].reverse()) visit(top - 1)
        for (const place of order) {
          for (const [i, [start, limit]] of games.entries()) {
            if (start !== place) continue
            const way = [place]
            while (to[way[0]] !== undefined) way.unshift(to[way[0]])
            const last = way.find((t) => total[place] - total[t] <= limit), spent = total[place] - total[last], rest = limit - spent
            const goal = goals[last][1], lone = goal !== undefined && away(last, goal) <= rest ? away(last, goal) : 0
            const one = first[place] - first[last] + lone, two = spent - (first[place] - first[last])
            answers[i] = [one, two]
            const reach = last === place ? `No pair fits into ${limit}.` : `Pairs lead to ${v[last]} and take ${spent}.`
            yield { at: ['down', 'find', ...(lone ? ['lone'] : []), 'write'], say: `Game ${i + 1}, from ${v[place]}, limit ${limit}. ${reach} ${lone ? `The first player goes on alone to ${v[goal]}, a move of ${lone}.` : 'Nobody goes on alone.'} Moved: ${one} and ${two}.`, vars: { limit }, row: row(lone ? goal : last, { now: [place], good: lone ? [goal] : last === place ? [] : [last] }), store: draw(), tree: forest({ now: [place + 1], ...(last === place ? {} : { good: [last + 1] }), pair: way.filter((t) => t !== place && t !== last && total[t] > total[last]).map((t) => t + 1) }) }
          }
        }
        yield { at: 'end', say: result(answers), vars: {}, row: row(), store: draw(), tree: forest() }
        return answers
      },
      code: {
        python: `
from bisect import bisect_left

def how_far(numbers, games):
    n = len(numbers)
    store, place_at = [], {v: place for place, v in enumerate(numbers)}   #@ begin
    near, second = [n] * (n + 1), [n] * (n + 1)        #@ begin
    for place in range(n - 1, -1, -1):
        v = numbers[place]                             #@ place
        at = bisect_left(store, v)                     #@ place
        low, high = at - 1, at                         #@ place
        for pick in (near, second):                    #@ pick
            if low >= 0 and (high == len(store) or v - store[low] <= store[high] - v):   #@ pick
                pick[place] = place_at[store[low]]
                low -= 1
            elif high < len(store):
                pick[place] = place_at[store[high]]
                high += 1
        store.insert(at, v)                            #@ put

    def away(a, b):
        return abs(numbers[a] - numbers[b])

    first, total = [0] * (n + 1), [0] * (n + 1)        #@ tree
    kids, asked = [[] for _ in range(n + 1)], [[] for _ in range(n)]   #@ tree
    for place in range(n - 1, -1, -1):                 #@ tree
        middle = second[place]                         #@ tree
        end = near[middle]                             #@ tree
        if end < n:
            first[place] = first[end] + away(place, middle)
            total[place] = total[end] + away(place, middle) + away(middle, end)
        kids[end].append(place)                        #@ tree
    for i, game in enumerate(games):                   #@ tree
        asked[game[0]].append(i)                       #@ tree

    answers = [None] * len(games)
    way, sums = [n] * (n + 1), [0] * (n + 1)
    stack = [(place, 1) for place in kids[n]]
    while stack:
        place, depth = stack.pop()                     #@ down
        way[depth], sums[depth] = place, total[place]  #@ down
        for i in asked[place]:                         #@ down
            limit = games[i][1]                        #@ find
            last = way[bisect_left(sums, total[place] - limit, 1, depth + 1)]   #@ find
            one, both = first[place] - first[last], total[place] - total[last]   #@ find
            goal = second[last]                        #@ find
            if goal < n and both + away(last, goal) <= limit:   #@ find
                one += away(last, goal)                #@ lone
                both += away(last, goal)               #@ lone
            answers[i] = [one, both - one]             #@ write
        for kid in kids[place]:                        #@ down
            stack.append((kid, depth + 1))
    return answers                                     #@ end
`,
        js: `
function howFar(numbers, games) {
  const n = numbers.length, away = (a, b) => Math.abs(numbers[a] - numbers[b]);
  const store = [], placeAt = new Map(numbers.map((v, place) => [v, place]));   //@ begin
  const near = Array(n + 1).fill(n), second = Array(n + 1).fill(n);   //@ begin
  // first place from low on whose number is not smaller than x
  function search(list, x, low, high) {
    while (low < high) {
      const middle = (low + high) >> 1;
      if (list[middle] < x) low = middle + 1;
      else high = middle;
    }
    return low;
  }
  for (let place = n - 1; place >= 0; place--) {
    const v = numbers[place], at = search(store, v, 0, store.length);   //@ place
    let low = at - 1, high = at;                       //@ place
    for (const pick of [near, second]) {               //@ pick
      if (low >= 0 && (high === store.length || v - store[low] <= store[high] - v)) {   //@ pick
        pick[place] = placeAt.get(store[low--]);
      } else if (high < store.length) {
        pick[place] = placeAt.get(store[high++]);
      }
    }
    store.splice(at, 0, v);                            //@ put
  }
  const first = Array(n + 1).fill(0), total = Array(n + 1).fill(0);   //@ tree
  const kids = Array.from({ length: n + 1 }, () => []);   //@ tree
  const asked = numbers.map(() => []);                 //@ tree
  for (let place = n - 1; place >= 0; place--) {       //@ tree
    const middle = second[place], end = near[middle];   //@ tree
    if (end < n) {
      first[place] = first[end] + away(place, middle);
      total[place] = total[end] + away(place, middle) + away(middle, end);
    }
    kids[end].push(place);                             //@ tree
  }
  games.forEach(([start], i) => asked[start].push(i));   //@ tree
  const answers = Array(games.length), way = [n], sums = [0];
  const stack = kids[n].map((place) => [place, 1]);
  while (stack.length) {
    const [place, depth] = stack.pop();                //@ down
    way[depth] = place;                                //@ down
    sums[depth] = total[place];                        //@ down
    for (const i of asked[place]) {                    //@ down
      const limit = games[i][1];                       //@ find
      const last = way[search(sums, total[place] - limit, 1, depth)];   //@ find
      let one = first[place] - first[last], both = total[place] - total[last];   //@ find
      const goal = second[last];                       //@ find
      if (goal < n && both + away(last, goal) <= limit) {   //@ find
        one += away(last, goal);                       //@ lone
        both += away(last, goal);                      //@ lone
      }
      answers[i] = [one, both - one];                  //@ write
    }
    for (const kid of kids[place]) stack.push([kid, depth + 1]);   //@ down
  }
  return answers;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int away(int[] numbers, int a, int b) { return Math.abs(numbers[a] - numbers[b]); }

  static int[][] howFar(int[] numbers, int[][] games) {
    int n = numbers.length;
    TreeMap<Integer, Integer> store = new TreeMap<>();   //@ begin
    int[] near = new int[n + 1], second = new int[n + 1];   //@ begin
    Arrays.fill(near, n);                              //@ begin
    Arrays.fill(second, n);                            //@ begin
    for (int place = n - 1; place >= 0; place--) {
      int v = numbers[place];                          //@ place
      Map.Entry<Integer, Integer> low = store.lowerEntry(v), high = store.higherEntry(v);   //@ place
      for (int[] pick : new int[][] {near, second}) {   //@ pick
        if (low != null && (high == null || v - low.getKey() <= high.getKey() - v)) {   //@ pick
          pick[place] = low.getValue();
          low = store.lowerEntry(low.getKey());
        } else if (high != null) {
          pick[place] = high.getValue();
          high = store.higherEntry(high.getKey());
        }
      }
      store.put(v, place);                             //@ put
    }
    long[] first = new long[n + 1], total = new long[n + 1];   //@ tree
    List<List<Integer>> kids = new ArrayList<>(), asked = new ArrayList<>();   //@ tree
    for (int i = 0; i <= n; i++) kids.add(new ArrayList<>());    //@ tree
    for (int i = 0; i <= n; i++) asked.add(new ArrayList<>());   //@ tree
    for (int place = n - 1; place >= 0; place--) {     //@ tree
      int middle = second[place], end = near[middle];   //@ tree
      if (end < n) {
        int one = away(numbers, place, middle);
        first[place] = first[end] + one;
        total[place] = total[end] + one + away(numbers, middle, end);
      }
      kids.get(end).add(place);                        //@ tree
    }
    for (int i = 0; i < games.length; i++) asked.get(games[i][0]).add(i);   //@ tree
    int[][] answers = new int[games.length][];
    int[] way = new int[n + 1], depth = new int[n + 1];
    long[] sums = new long[n + 1];
    Deque<Integer> stack = new ArrayDeque<>(kids.get(n));
    while (!stack.isEmpty()) {
      int place = stack.pop(), end = near[second[place]];   //@ down
      depth[place] = depth[end] + 1;                   //@ down
      way[depth[place]] = place;                       //@ down
      sums[depth[place]] = total[place];               //@ down
      for (int i : asked.get(place)) {                 //@ down
        int limit = games[i][1], low = 1, high = depth[place];   //@ find
        while (low < high) {                           //@ find
          int middle = (low + high) / 2;
          if (sums[middle] < total[place] - limit) low = middle + 1;
          else high = middle;
        }
        int last = way[low], goal = second[last];      //@ find
        long one = first[place] - first[last], both = total[place] - total[last];   //@ find
        if (goal < n && both + away(numbers, last, goal) <= limit) {   //@ find
          one += away(numbers, last, goal);            //@ lone
          both += away(numbers, last, goal);           //@ lone
        }
        answers[i] = new int[] {(int) one, (int) (both - one)};   //@ write
      }
      for (int kid : kids.get(place)) stack.push(kid);   //@ down
    }
    return answers;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <map>
#include <vector>
using namespace std;

vector<vector<int>> howFar(vector<int>& numbers, vector<vector<int>>& games) {
  int n = numbers.size();
  auto away = [&](int a, int b) { return abs(numbers[a] - numbers[b]); };
  map<int, int> store;                                 //@ begin
  vector<int> near(n + 1, n), second(n + 1, n);        //@ begin
  for (int place = n - 1; place >= 0; place--) {
    int v = numbers[place];                            //@ place
    auto high = store.lower_bound(v);                  //@ place
    auto low = make_reverse_iterator(high);            //@ place
    for (auto pick : {&near, &second}) {               //@ pick
      bool up = high != store.end();                   //@ pick
      if (low != store.rend() && (!up || v - low->first <= high->first - v)) {   //@ pick
        (*pick)[place] = (low++)->second;
      } else if (up) {
        (*pick)[place] = (high++)->second;
      }
    }
    store[v] = place;                                  //@ put
  }
  vector<long long> first(n + 1, 0), total(n + 1, 0), sums(n + 1, 0);   //@ tree
  vector<vector<int>> kids(n + 1), asked(n + 1);       //@ tree
  for (int place = n - 1; place >= 0; place--) {       //@ tree
    int middle = second[place], end = near[middle];    //@ tree
    if (end < n) {
      first[place] = first[end] + away(place, middle);
      total[place] = total[end] + away(place, middle) + away(middle, end);
    }
    kids[end].push_back(place);                        //@ tree
  }
  for (size_t i = 0; i < games.size(); i++) asked[games[i][0]].push_back(i);   //@ tree
  vector<vector<int>> answers(games.size());
  vector<int> way(n + 1, n), depth(n + 1, 0), stack = kids[n];
  while (!stack.empty()) {
    int place = stack.back(), d = depth[near[second[place]]] + 1;   //@ down
    stack.pop_back();                                  //@ down
    depth[place] = d;                                  //@ down
    way[d] = place;                                    //@ down
    sums[d] = total[place];                            //@ down
    for (int i : asked[place]) {                       //@ down
      int limit = games[i][1];                         //@ find
      auto from = sums.begin() + 1;                    //@ find
      int last = way[lower_bound(from, from + d, total[place] - limit) - sums.begin()];   //@ find
      long long one = first[place] - first[last], both = total[place] - total[last];   //@ find
      int goal = second[last];                         //@ find
      if (goal < n && both + away(last, goal) <= limit) {   //@ find
        one += away(last, goal);                       //@ lone
        both += away(last, goal);                      //@ lone
      }
      answers[i] = {(int)one, (int)(both - one)};      //@ write
    }
    for (int kid : kids[place]) stack.push_back(kid);   //@ down
  }
  return answers;                                      //@ end
}
`,
      },
    },
    {
      id: 'chain-and-doubling',
      name: 'Chain that loses numbers, arrows that double',
      time: 'O((n + q) log n)', space: 'O(n log n)', growth: false,
      cost: '`n` numbers are sorted once, and each leaves the chain in a few steps. 60,000 numbers need 15 levels of arrows, and a game asks each level once.',
      idea: [
        'Sort the numbers by value and chain them. Take them out from left to right. When a number is due, all that are left in the chain stand further right in the row, so the closest one is a neighbour. The second closest is the other neighbour or the next one on the same side: four candidates at most.',
        'The two rules take turns, which spoils the usual jumping ahead. But a **pair** of moves always follows the same rule: first player, then second. Note for each number where a pair ends and how far each player moves in it.',
        'Two arrows of one pair make an arrow of two pairs, two of those make four, and so on. A game tries the longest arrows first and takes each one that fits into its limit. At the end the first player may manage one more move alone.',
      ],
      right: [
        'In the chain nothing stands between a number and its neighbour, so no other number on that side is closer. For the second closest the same holds after the closest is left out. Numbers further left cannot disturb, they have left already.',
        'No move gives length back. So if a game can make m pairs, it can make every smaller number too. Written in powers of two, the largest possible m is found from the largest power down, as a number is from its first digit. After m pairs no further pair fits, so at most one move of the first player is left.',
      ],
      use: 'When many walkers follow fixed arrows and you ask where they are after a distance. If rules take turns in a fixed order, pack one full round into one arrow.',
      views: { row: { type: 'row', label: 'numbers from left to right', bars: true }, chain: { type: 'row', label: 'sorted chain, only numbers further right', index: false }, jumps: { type: 'grid', label: 'where pairs of moves end' } },
      *steps({ numbers: v, games }) {
        const n = v.length, row = rowOf(v), goals = v.map((_, place) => picksOf(v, place)), away = (a, b) => Math.abs(v[a] - v[b])
        let chain = range(0, n).sort((a, b) => v[a] - v[b])
        const draw = (tone = {}) => ({ cells: chain.map((t) => v[t]), ids: chain.map((t) => `t${t}`), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.filter((t) => t !== undefined).map((t) => chain.indexOf(t))])) })
        const sizes = [1]
        while (2 * sizes[sizes.length - 1] <= n / 2) sizes.push(2 * sizes[sizes.length - 1])
        const levels = []
        const table = (tone = {}, arrows = []) => ({ rows: sizes.map((_, l) => range(0, n).map((t) => (levels[l]?.[t] ? v[levels[l][t].to] : ''))), top: v.map(String), left: sizes.map(pairsOf), tone, ...(arrows.length ? { arrows } : {}) })
        yield { at: 'begin', say: 'Sort the numbers and chain them. Each one knows the next smaller and the next larger one.', vars: {}, row: row(), chain: draw(), jumps: table() }
        for (let place = 0; place < n; place++) {
          const [a, b] = goals[place]
          yield { at: ['pick', 'leave'], say: `${v[place]} is due. ${inWords(v, place)} Then ${v[place]} leaves the chain.`, vars: {}, row: row(place, { gone: range(0, place), now: [place] }, 'place'), chain: draw({ now: [place], pair: [a], good: [b] }) }
          chain = chain.filter((t) => t !== place)
        }
        levels.push(v.map((_, place) => {
          const middle = goals[place][1], to = middle === undefined ? undefined : goals[middle][0]
          return to === undefined ? null : { to, one: away(place, middle), two: away(middle, to) }
        }))
        const some = (l) => levels[l].findIndex((x) => x)
        const t = some(0)
        yield { at: 'pairs', say: t < 0 ? 'From no number two moves in a row are possible.' : `One pair from ${v[t]}: the first player to ${v[goals[t][1]]}, the second to ${v[levels[0][t].to]}. Note this for each number.`, vars: {}, row: row(undefined, t < 0 ? {} : { now: [t], pair: [goals[t][1]], good: [levels[0][t].to] }), chain: draw(), jumps: table(t < 0 ? {} : { now: [[0, t]] }, t < 0 ? [] : [[[0, t], [0, levels[0][t].to]]]) }
        for (let l = 1; l < sizes.length; l++) {
          const last = levels[l - 1]
          levels.push(last.map((x) => { const y = x && last[x.to]; return y ? { to: y.to, one: x.one + y.one, two: x.two + y.two } : null }))
          const s = some(l), half = s < 0 ? null : last[s]
          yield { at: 'double', say: s < 0 ? `Nobody can make ${pairsOf(sizes[l])}.` : `Put two arrows together: ${v[s]} to ${v[half.to]} and ${v[half.to]} to ${v[levels[l][s].to]} make ${pairsOf(sizes[l])}.`, vars: {}, row: row(undefined, s < 0 ? {} : { now: [s], pair: [half.to], good: [levels[l][s].to] }), chain: draw(), jumps: table(s < 0 ? {} : { now: [[l, s]], pair: [[l - 1, s], [l - 1, half.to]] }, s < 0 ? [] : [[[l - 1, s], [l - 1, half.to]], [[l - 1, half.to], [l - 1, levels[l][s].to]]]) }
        }
        const answers = []
        for (const [i, [start, limit]] of games.entries()) {
          let place = start, rest = limit, one = 0, two = 0, head = `Game ${i + 1} from ${v[start]}, limit ${limit}. `
          let at = ['start', 'try']
          for (let l = sizes.length - 1; l >= 0; l--) {
            const x = levels[l][place]
            if (!x || x.one + x.two > rest) continue
            one += x.one; two += x.two; rest -= x.one + x.two
            yield { at: [...at, 'jump'], say: `${head}${pairsOf(sizes[l])} to ${v[x.to]} ${l ? 'take' : 'takes'} ${x.one} and ${x.two}. That fits.`, vars: { rest }, row: row(x.to, { now: [place], good: [x.to] }), chain: draw(), jumps: table({ good: [[l, place]] }, [[[l, place], [l, x.to]]]) }
            place = x.to
            head = ''
            at = ['try']
          }
          const goal = goals[place][1], cost = goal === undefined ? 0 : away(place, goal), lone = goal !== undefined && cost <= rest
          if (lone) one += cost
          answers.push([one, two])
          yield { at: [...at, 'ask', ...(lone ? ['lone'] : []), 'write'], say: `${head}No ${head ? '' : 'further '}pair fits. ${goal === undefined ? 'The first player has no goal either' : lone ? `The first player goes on alone to ${v[goal]}, a move of ${cost}` : `Alone the first player would need ${cost}, too much`}. Moved: ${one} and ${two}.`, vars: { rest: lone ? rest - cost : rest }, row: row(lone ? goal : place, { now: [place], ...(goal === undefined ? {} : { [lone ? 'good' : 'bad']: [goal] }) }), chain: draw(), jumps: table() }
        }
        yield { at: 'end', say: result(answers), vars: {}, row: row(), chain: draw(), jumps: table() }
        return answers
      },
      code: {
        python: `
def how_far(numbers, games):
    n, far = len(numbers), 10 ** 10
    v = numbers + [-far, far]                          #@ begin
    chain = [n] + sorted(range(n), key=numbers.__getitem__) + [n + 1]   #@ begin
    before, after = [n] * (n + 2), [n + 1] * (n + 2)   #@ begin
    for a, b in zip(chain, chain[1:]):                 #@ begin
        after[a], before[b] = b, a                     #@ begin
    near, second = [n] * n, [n] * n                    #@ begin
    for place in range(n):
        low, high = before[place], after[place]        #@ pick
        for pick in (near, second):                    #@ pick
            if v[place] - v[low] <= v[high] - v[place]:   #@ pick
                pick[place], low = low, before[low]
            else:
                pick[place], high = high, after[high]
        after[before[place]] = after[place]            #@ leave
        before[after[place]] = before[place]           #@ leave

    # n stands for "nowhere", and getting there is too far for any limit
    lone, to = [far] * (n + 1), [n] * (n + 1)          #@ pairs
    first, other = [far] * (n + 1), [0] * (n + 1)      #@ pairs
    for place in range(n):                             #@ pairs
        middle = second[place]                         #@ pairs
        if middle < n:                                 #@ pairs
            lone[place] = abs(v[middle] - v[place])
            if near[middle] < n:
                to[place], first[place] = near[middle], lone[place]
                other[place] = abs(v[near[middle]] - v[middle])
    levels = [(to, first, other)]                      #@ pairs
    while 2 ** len(levels) <= n / 2:
        to, first, other = levels[-1]                  #@ double
        levels.append(([to[t] for t in to],            #@ double
                       [x + first[t] for x, t in zip(first, to)],    #@ double
                       [x + other[t] for x, t in zip(other, to)]))   #@ double

    answers = []
    levels.reverse()
    for place, rest in games:                          #@ start
        one = two = 0                                  #@ start
        for to, first, other in levels:                #@ try
            cost = first[place] + other[place]         #@ try
            if cost <= rest:                           #@ try
                one += first[place]                    #@ jump
                two += other[place]                    #@ jump
                rest -= cost                           #@ jump
                place = to[place]                      #@ jump
        if lone[place] <= rest:                        #@ ask
            one += lone[place]                         #@ lone
        answers.append([one, two])                     #@ write
    return answers                                     #@ end
`,
        js: `
function howFar(numbers, games) {
  const n = numbers.length, far = 1e10;
  const v = [...numbers, -far, far];                   //@ begin
  const order = numbers.map((_, place) => place).sort((a, b) => v[a] - v[b]);   //@ begin
  const chain = [n, ...order, n + 1];                  //@ begin
  const before = Array(n + 2).fill(n), after = Array(n + 2).fill(n + 1);   //@ begin
  for (let i = 0; i <= n; i++) {                       //@ begin
    after[chain[i]] = chain[i + 1];                    //@ begin
    before[chain[i + 1]] = chain[i];                   //@ begin
  }
  const near = Array(n).fill(n), second = Array(n).fill(n);   //@ begin
  for (let place = 0; place < n; place++) {
    let low = before[place], high = after[place];      //@ pick
    for (const pick of [near, second]) {               //@ pick
      if (v[place] - v[low] <= v[high] - v[place]) {   //@ pick
        pick[place] = low;
        low = before[low];
      } else {
        pick[place] = high;
        high = after[high];
      }
    }
    after[before[place]] = after[place];               //@ leave
    before[after[place]] = before[place];              //@ leave
  }
  // n stands for "nowhere", and getting there is too far for any limit
  const lone = Array(n + 1).fill(far), levels = [];    //@ pairs
  let to = Array(n + 1).fill(n);                       //@ pairs
  let first = Array(n + 1).fill(far), other = Array(n + 1).fill(0);   //@ pairs
  for (let place = 0; place < n; place++) {            //@ pairs
    const middle = second[place];                      //@ pairs
    if (middle >= n) continue;                         //@ pairs
    lone[place] = Math.abs(v[middle] - v[place]);
    if (near[middle] >= n) continue;
    to[place] = near[middle];
    first[place] = lone[place];
    other[place] = Math.abs(v[to[place]] - v[middle]);
  }
  levels.push({ to, first, other });                   //@ pairs
  for (let pairs = 2; pairs <= n / 2; pairs *= 2) {
    const last = levels[0];                            //@ double
    to = last.to.map((t) => last.to[t]);               //@ double
    first = last.first.map((x, i) => x + last.first[last.to[i]]);   //@ double
    other = last.other.map((x, i) => x + last.other[last.to[i]]);   //@ double
    levels.unshift({ to, first, other });              //@ double
  }
  return games.map(([start, limit]) => {               //@ end
    let place = start, rest = limit, one = 0, two = 0;   //@ start
    for (const { to, first, other } of levels) {       //@ try
      const cost = first[place] + other[place];        //@ try
      if (cost > rest) continue;                       //@ try
      one += first[place];                             //@ jump
      two += other[place];                             //@ jump
      rest -= cost;                                    //@ jump
      place = to[place];                               //@ jump
    }
    if (lone[place] <= rest) {                         //@ ask
      one += lone[place];                              //@ lone
    }
    return [one, two];                                 //@ write
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] howFar(int[] numbers, int[][] games) {
    int n = numbers.length, size = 1;
    long far = 10_000_000_000L;
    long[] v = new long[n + 2];                        //@ begin
    Integer[] order = new Integer[n];                  //@ begin
    for (int i = 0; i < n; i++) { v[i] = numbers[i]; order[i] = i; }   //@ begin
    v[n] = -far;                                       //@ begin
    v[n + 1] = far;                                    //@ begin
    Arrays.sort(order, (a, b) -> numbers[a] - numbers[b]);   //@ begin
    int[] before = new int[n + 2], after = new int[n + 2];   //@ begin
    int last = n;                                      //@ begin
    for (int place : order) { before[place] = last; after[last] = place; last = place; }   //@ begin
    after[last] = after[n + 1] = n + 1;                //@ begin
    before[n + 1] = last;                              //@ begin
    before[n] = n;                                     //@ begin
    int[] near = new int[n], second = new int[n];      //@ begin
    for (int place = 0; place < n; place++) {
      int low = before[place], high = after[place];    //@ pick
      for (int[] pick : new int[][] {near, second}) {   //@ pick
        boolean down = v[place] - v[low] <= v[high] - v[place];   //@ pick
        pick[place] = down ? low : high;               //@ pick
        if (down) low = before[low];
        else high = after[high];
      }
      after[before[place]] = after[place];             //@ leave
      before[after[place]] = before[place];            //@ leave
    }
    while (1 << size <= n / 2) size++;                 //@ pairs
    // n stands for "nowhere", and getting there is too far for any limit
    int[][] to = new int[size][n + 1];                 //@ pairs
    long[][] first = new long[size][n + 1], other = new long[size][n + 1];   //@ pairs
    long[] lone = new long[n + 1];                     //@ pairs
    Arrays.fill(to[0], n);                             //@ pairs
    Arrays.fill(first[0], far);                        //@ pairs
    Arrays.fill(lone, far);                            //@ pairs
    for (int place = 0; place < n; place++) {          //@ pairs
      int middle = second[place];                      //@ pairs
      if (middle >= n) continue;                       //@ pairs
      lone[place] = Math.abs(v[middle] - v[place]);
      if (near[middle] >= n) continue;
      to[0][place] = near[middle];
      first[0][place] = lone[place];
      other[0][place] = Math.abs(v[near[middle]] - v[middle]);
    }
    for (int j = 1; j < size; j++) {
      for (int place = 0; place <= n; place++) {       //@ double
        int half = to[j - 1][place];                   //@ double
        to[j][place] = to[j - 1][half];                //@ double
        first[j][place] = first[j - 1][place] + first[j - 1][half];   //@ double
        other[j][place] = other[j - 1][place] + other[j - 1][half];   //@ double
      }
    }
    int[][] answers = new int[games.length][];
    for (int i = 0; i < games.length; i++) {           //@ start
      int place = games[i][0];                         //@ start
      long rest = games[i][1], one = 0, two = 0;       //@ start
      for (int j = size - 1; j >= 0; j--) {            //@ try
        long cost = first[j][place] + other[j][place];   //@ try
        if (cost > rest) continue;                     //@ try
        one += first[j][place];                        //@ jump
        two += other[j][place];                        //@ jump
        rest -= cost;                                  //@ jump
        place = to[j][place];                          //@ jump
      }
      if (lone[place] <= rest) {                       //@ ask
        one += lone[place];                            //@ lone
      }
      answers[i] = new int[] {(int) one, (int) two};   //@ write
    }
    return answers;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

vector<vector<int>> howFar(vector<int>& numbers, vector<vector<int>>& games) {
  int n = numbers.size(), size = 1;
  const long long far = 10000000000LL;
  vector<long long> v(numbers.begin(), numbers.end());   //@ begin
  v.push_back(-far);                                   //@ begin
  v.push_back(far);                                    //@ begin
  vector<int> order(n), before(n + 2, n), after(n + 2, n + 1);   //@ begin
  iota(order.begin(), order.end(), 0);                 //@ begin
  sort(order.begin(), order.end(), [&](int a, int b) { return v[a] < v[b]; });   //@ begin
  int last = n;                                        //@ begin
  for (int place : order) before[place] = last, after[last] = place, last = place;   //@ begin
  after[last] = n + 1;                                 //@ begin
  before[n + 1] = last;                                //@ begin
  vector<int> near(n, n), second(n, n);                //@ begin
  for (int place = 0; place < n; place++) {
    int low = before[place], high = after[place];      //@ pick
    for (auto pick : {&near, &second}) {               //@ pick
      bool down = v[place] - v[low] <= v[high] - v[place];   //@ pick
      (*pick)[place] = down ? low : high;              //@ pick
      if (down) low = before[low];
      else high = after[high];
    }
    after[before[place]] = after[place];               //@ leave
    before[after[place]] = before[place];              //@ leave
  }
  while (1 << size <= n / 2) size++;                   //@ pairs
  // n stands for "nowhere", and getting there is too far for any limit
  vector<vector<int>> to(size, vector<int>(n + 1, n));   //@ pairs
  vector<vector<long long>> first(size, vector<long long>(n + 1, far));   //@ pairs
  vector<vector<long long>> other(size, vector<long long>(n + 1, 0));     //@ pairs
  vector<long long> lone(n + 1, far);                  //@ pairs
  for (int place = 0; place < n; place++) {            //@ pairs
    int middle = second[place];                        //@ pairs
    if (middle >= n) continue;                         //@ pairs
    lone[place] = llabs(v[middle] - v[place]);
    if (near[middle] >= n) continue;
    to[0][place] = near[middle];
    first[0][place] = lone[place];
    other[0][place] = llabs(v[near[middle]] - v[middle]);
  }
  for (int j = 1; j < size; j++) {
    for (int place = 0; place <= n; place++) {         //@ double
      int half = to[j - 1][place];                     //@ double
      to[j][place] = to[j - 1][half];                  //@ double
      first[j][place] = first[j - 1][place] + first[j - 1][half];   //@ double
      other[j][place] = other[j - 1][place] + other[j - 1][half];   //@ double
    }
  }
  vector<vector<int>> answers;
  for (auto& game : games) {                           //@ start
    int place = game[0];                               //@ start
    long long rest = game[1], one = 0, two = 0;        //@ start
    for (int j = size - 1; j >= 0; j--) {              //@ try
      long long cost = first[j][place] + other[j][place];   //@ try
      if (cost > rest) continue;                       //@ try
      one += first[j][place];                          //@ jump
      two += other[j][place];                          //@ jump
      rest -= cost;                                    //@ jump
      place = to[j][place];                            //@ jump
    }
    if (lone[place] <= rest) {                         //@ ask
      one += lone[place];                              //@ lone
    }
    answers.push_back({(int)one, (int)two});           //@ write
  }
  return answers;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Lets the second player begin', js: playing({ roles: '[near, second]' }) },
    { name: 'Takes the larger number when two are equally close', js: playing({ tie: '<' }) },
    { name: 'Compares only the two direct neighbours', js: playing({ direct: true }) },
    { name: 'Moves only in full pairs', js: playing({ alone: false }) },
    { name: 'Forbids a move that just reaches the limit', js: playing({ fits: '<' }) },
    { name: 'Takes the only number left as the second closest', js: playing({ only: 'if (second[place] >= n) second[place] = near[place];' }) },
  ],
  mistakes: [
    { title: 'Looking only at the direct neighbours', text: 'The two closest values may both be smaller, or both larger. After the first one is chosen, the next one behind it joins the comparison.', wrong: 'Compares only the two direct neighbours', shows: { numbers: [30, 28, 25, 50], games: [[0, 60]] } },
    { title: 'Doubling single moves', text: 'An arrow of two moves cannot be put together from two equal arrows of one move, because the rules take turns. Begin the doubling with a pair: first player, then second.' },
    { title: 'Forgetting the last single move', text: 'When no pair fits any more, the first half of one may still fit. It belongs to the first player, and it is at most one move.', wrong: 'Moves only in full pairs', shows: { numbers: [5, 6, 8], games: [[0, 3]] } },
    { title: 'Leaving “nowhere” without a length', text: 'Give the arrow to nowhere a length that no limit allows. It stays too long in every doubled arrow, and no search needs an extra question. The sums need 64 bits then.' },
    { title: 'Taking the larger of two that are equally close', text: 'The smaller number counts as the closer one. So it is the goal of the second player, and the larger one may be the goal of the first.', wrong: 'Takes the larger number when two are equally close', shows: { numbers: [6, 8, 4], games: [[0, 9]] } },
  ],
  questions: [
    { q: 'Why take the numbers out instead of putting them in?', a: 'To put a number into a sorted chain you have to search its place first. To take one out you only need its own two arrows. So the chain is built once by sorting, and then it only gets shorter.' },
    { q: 'What if three players take turns?', a: 'Then pack three moves into one arrow. At the end up to two single moves may be left over, by the first and the second player.' },
    { q: 'How do I find the number on which a game ends?', a: 'You have it already: it is where the last arrow points. If the first player moves once more alone, it is the goal of that move. Return it together with the two lengths.' },
    { q: 'Could I save the memory for 15 levels?', a: 'Yes, with the tree: it keeps one way at a time and finds the end of a game by halving. For that it has to know all games before it starts.' },
    { q: 'Why does a game try the long arrows first?', a: 'Because each length is then needed at most once. If an arrow of 8 pairs fitted twice, the one of 16 would have been taken before. Beginning with the short ones, you would have to come back to them.' },
  ],
  related: ['closest-earlier-value-for-every-day', 'where-am-i-after-k-steps', 'common-ancestor-for-many-pairs', 'middle-value-while-numbers-leave'],
}
