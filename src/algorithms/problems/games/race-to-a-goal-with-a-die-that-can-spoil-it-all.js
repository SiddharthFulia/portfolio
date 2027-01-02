const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
// Chances for all pairs, if the one who begins a new game wins it with chance x. Also what stopping and throwing again are worth in one turn
function table(goal, die, x) {
  const adds = die.filter((d) => d > 0), zeros = die.filter((d) => d === 0).length, waves = die.length - adds.length - zeros
  const chance = upTo(goal).map(() => Array(goal).fill(0))
  const turn = (a, b) => {
    const room = goal - a, fixed = zeros * (room > 1 ? 1 - chance[b][a + 1] : 1) + waves * (1 - x), best = Array(goal + 12).fill(1), again = [], stop = []
    for (let k = room - 1; k >= 0; k--) { again[k] = adds.reduce((s, d) => s + best[k + d], fixed) / die.length; stop[k] = k ? 1 - chance[b][a + k] : 0; best[k] = Math.max(again[k], stop[k]) }
    return { again, stop, best }
  }
  for (let total = 2 * goal - 2; total >= 0; total--) for (let a = Math.max(0, total - goal + 1); a <= Math.min(goal - 1, total); a++) chance[a][total - a] = turn(a, total - a).best[0]
  return { chance, turn, x: chance[0][0] }
}
const short = (v) => (v > 0.995 ? '1' : v.toFixed(2).slice(1))
const long = (v) => v.toFixed(4)
const sides = (die, tone = {}) => ({ rows: [die.map((d) => (d < 0 ? 'wave' : d))], tone: Object.fromEntries(Object.entries(tone).map(([k, all]) => [k, all.map((i) => [0, i])])) })
// The table as a picture, from the pairs with the sum `from` on
const field = (goal, chance, tone = {}, from = 0) => (goal > 10 ? { rows: [[short(chance[0][0])]], top: ['0'], left: ['0'] } : { rows: chance.map((r, a) => r.map((v, b) => (a + b >= from ? short(v) : ''))), top: upTo(goal).map(String), left: upTo(goal).map(String), tone })
const inside = (goal, all) => all.filter(([a, b]) => goal <= 10 || (a === 0 && b === 0))
const DIE = { type: 'grid', look: 'table', label: 'the die' }
const TABLE = { type: 'grid', look: 'table', label: 'your chance: you down, she across' }
// The true chance of a new game, as all three ways find it
function trueX(goal, die) { let x0 = 0.5, y0 = table(goal, die, x0).x, x = y0; for (;;) { const y = table(goal, die, x).x; if (Math.abs(y - x) < 1e-11) return x; const s = (y - y0) / (x - x0); x0 = x; y0 = y; x += (y - x) / (1 - s) } }

export default {
  rank: 23058,
  title: 'Race to a goal with a die that can spoil it all',
  also: ['pig dice game', 'pass the pigs', 'press your luck', 'jeopardy dice', 'optimal hold at twenty'],
  level: 'very hard',
  sections: ['dp-advanced', 'numbers'],
  parts: { games: 'score-and-chance' },
  tags: ['probability', 'dynamic programming', 'game theory'],
  topics: [],
  about: 'Two sand towers and a die with a wave on it. Stop in time or throw again, when one throw can wash away everything and start the game anew?',

  task: [
    'You and your sister build a sand tower each. Who first reaches a height of `goal` cm or more wins. All sides of the `die` are equally likely. In your turn you throw at least once, and after each throw you may **stop or throw again**.',
    'A **positive number** adds that many cm of sand to your bucket. If tower and bucket together reach the goal, you win at once. With a **0** the bucket tips over: only 1 cm is left for your tower, whatever was in it, and your turn ends. That 1 cm can win too. With a **-1** a wave washes away both towers and the bucket, and your sister begins a new game at 0 against 0.',
    'If you stop, the bucket goes onto your tower, and it is her turn. Both of you play as well as you can. At least one side is positive, so the game does end. Your tower has `own` cm, hers `other`, and you are about to throw. Return your chance to win, right to one millionth.',
  ],
  call: {
    name: 'winChance',
    takes: {
      goal: { type: 'int', label: 'Goal in cm', min: 1, max: 40, most: 10 },
      die: { type: 'int[]', label: 'Sides of the die', min: -1, max: 12, least: 1, upTo: 12, most: 8 },
      own: { type: 'int', label: 'Your tower', min: 0, max: 39, most: 9 },
      other: { type: 'int', label: 'Her tower', min: 0, max: 39, most: 9 },
    },
    gives: 'double',
    valid: ({ goal, die, own, other }) => (own >= goal || other >= goal ? 'Both towers are still lower than the goal.' : die.some((d) => d > 0) ? undefined : 'At least one side is a positive number.'),
  },
  examples: [
    { in: { goal: 6, die: [2, 0, 0, -1], own: 1, other: 0 }, out: 0.5347952995, why: 'After a first 2 it is right to stop with 2 cm in the bucket. That wins with a chance of 0.579, and throwing again with 0.575. If your sister had 4 cm already, throwing again would be right.' },
    { in: { goal: 2, die: [1, -1], own: 0, other: 0 }, out: 0.5714285714, why: 'Call the chance x. A wave comes at once in 1/2 of all games, or after a 1 in 1/4, and then you have 1 - x. In the last 1/4 you win. So x = 3/4 · (1 - x) + 1/4, and x is 4/7. Stopping after the first 1 would be worse.' },
    { in: { goal: 3, die: [0, 0, 2], own: 1, other: 2 }, out: 0.3333333333, why: 'The 2 wins. With a 0 your tower has 2 cm, but then every side wins for your sister: the 0 as well, because 1 cm is all she needs.' },
  ],
  limits: [
    { is: 'A goal of 1 to 40 cm', so: 'There are 1,600 pairs of towers, and 32,800 positions if the bucket counts as well. All of them fit into a table.' },
    { is: '1 to 12 sides with numbers from -1 to 12', so: 'The same number may be there several times. With waves on half of the sides a game begins anew thousands of times before it ends.' },
  ],
  hints: [
    'Describe a position by your tower, her tower and your bucket. Which positions does it lead to, if there were no wave? Can it ever come back to itself?',
    'The sum of the two towers never falls, except for the wave. So everything would be easy if you knew the chance at 0 against 0. It is a single number. Call it x.',
    'Guess x, fill the whole table with it, and look at what comes out at 0 against 0. If it is the same as your guess, the table is right. Otherwise, in which direction was the guess wrong, and by how much?',
  ],
  asks: {
    views: { beach: { type: 'grid', look: 'table', label: 'centimetres of sand' }, die: DIE },
    *steps({ goal, die, own, other }) {
      const beach = (a, k, b, tone = {}) => ({ rows: [[a, k], [b, '']], top: ['tower', 'bucket'], left: ['you', 'sister'], tone }), show = (say, state, tone = {}) => ({ say, beach: state, die: sides(die, tone) })
      yield show(`The goal is ${goal} cm. Your tower has ${own} cm and your sister’s none. It is your turn, and the die has four sides.`, beach(own, 0, other))
      yield show('You throw the 2. Now you may stop, and the 2 cm are safe from the next 0. Or you throw again.', beach(own, 2, other, { now: [[0, 1]] }), { now: [0] })
      yield show('Say you throw again and get a 0. The bucket tips over, only 1 cm reaches your tower, and it is her turn.', beach(own + 1, 0, other, { bad: [[0, 1]], now: [[0, 0]] }), { bad: [1, 2] })
      yield show('Or the wave comes. It takes both towers, also the sand that was safe from the 0. Your sister begins a new game.', beach(0, 0, 0, { bad: [[0, 0], [0, 1], [1, 0]] }), { bad: [3] })
      yield show('So here you stop. Your tower has 3 cm, and your sister throws.', beach(own + 2, 0, other, { good: [[0, 0]] }))
      yield show('If she had 4 cm already, you would throw again. A single 2 is all she needs, so there is no time to be careful.', beach(own, 2, 4, { now: [[0, 1]], bad: [[1, 0]] }))
      yield show('If both always decide as well as they can, you win about 53 of 100 games from here. Return 0.5347952995.', beach(own, 0, other, { good: [[0, 0]] }))
    },
  },
  hidden: [
    { name: 'A goal that only the wave can miss', in: { goal: 1, die: [0, -1, 3], own: 0, other: 0 }, breaks: 'Forgetting that the 1 cm left after a 0 can win. Here 0 and 3 both win, and the answer is 3/4.', catches: ['Takes one half for a new game', 'Treats the wave like a 0'] },
    { name: 'A die without a zero', in: { goal: 9, die: [1, 3, -1, 2], own: 0, other: 4 }, breaks: 'Being careful. Without a zero there is nothing to save by stopping, as the wave takes towers and bucket alike.', catches: ['Stops when the average says so', 'Always stops after one throw'] },
    { name: 'A die without a wave', in: { goal: 9, die: [2, 0, 0, 3], own: 2, other: 5 }, breaks: 'Dividing by zero. Without a wave the guess does not matter, and two guesses in a row are the same.', catches: ['Never stops', 'Returns the chance of a new game'] },
    { name: 'Most sides are waves', in: { goal: 3, die: [1, -1, -1, -1], own: 0, other: 0 }, breaks: 'Stopping the rounds as soon as the change is small. Here the guess jumps from one side of the truth to the other.', catches: ['Takes one half for a new game', 'Ends the rounds too early', 'The same one begins after the wave'] },
    { name: 'Nothing can go wrong', in: { goal: 7, die: [2], own: 0, other: 6 }, breaks: 'Dividing by zero, or a rounding error. You throw until you have won, so the chance is exactly 1.', catches: ['Always stops after one throw'] },
    { name: 'Far behind', in: { goal: 10, die: [2, 3, 0, 0, -1], own: 0, other: 9 }, breaks: 'Stopping at a fixed sum. Your sister wins with four of five sides, so you have to go on as long as you can.', catches: ['Stops when the average says so'] },
    { name: 'Far ahead', in: { goal: 10, die: [3, 0, 0, 0, -1], own: 5, other: 0 }, breaks: 'Throwing again with 3 cm in the bucket. With 8 cm against none it is better to let her throw.', catches: ['Never stops'] },
    { name: 'Small steps', in: { goal: 10, die: [1, 1, 0, -1], own: 2, other: 2 }, breaks: 'Counting equal sides only once. The 1 stands on two of the four sides, so it is twice as likely.', catches: ['Always stops after one throw', 'Returns the chance of a new game'] },
    { name: 'Highest goal by chance', size: 40, make: 'random', breaks: 'Following every game with its own branches. With a goal of 40 there are more courses of the game than anyone can count.', catches: ['Returns the chance of a new game'] },
    { name: 'Highest goal, many zeros', size: 40, make: (r, n) => ({ goal: n, die: [1, 1, 1, 2, 2, 2, 3, 3, 0, 0, 0, -1], own: n >> 2, other: n >> 1 }), breaks: 'Never stopping, or always stopping at once. With three zeros and small numbers a full bucket belongs onto the tower, an almost empty one does not.', catches: ['Never stops', 'Always stops after one throw', 'Stops when the average says so'] },
    { name: 'Highest goal, waves on half of the sides', size: 40, make: (r, n) => ({ goal: n, die: [1, 2, 3, 4, 5, 5, -1, -1, -1, -1, -1, -1], own: 0, other: 0 }), breaks: 'Putting the result in again until it stays. Each round comes only a little nearer, as a turn without a wave up to the goal is so rare.', catches: ['put-the-result-in-again', 'Takes one half for a new game', 'Ends the rounds too early'] },
    { name: 'Highest goal, eleven numbers', size: 40, make: 'worst', breaks: 'Filling the table more often than needed. Each round looks at 32,800 positions with eleven numbers each.', catches: ['Takes one half for a new game', 'Treats the wave like a 0'] },
  ],
  random: (r, n) => {
    const goal = n ? Math.min(40, n) : r.int(1, 8), many = n ? 12 : r.int(2, 6), waves = r.int(0, many >> 1), zeros = r.int(0, (many - waves) >> 1)
    return { goal, die: r.shuffle(upTo(many).map((i) => (i < waves ? -1 : i < waves + zeros ? 0 : r.int(1, n ? 12 : 4)))), own: r.int(0, goal - 1), other: r.int(0, goal - 1) }
  },
  worst: (n) => { const goal = Math.min(40, n); return { goal, die: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1], own: 0, other: goal >> 1 } },

  approaches: [
    {
      id: 'put-the-result-in-again',
      name: 'Guess, fill the table, put the result in again',
      time: 'O(r · g³ · s)', space: 'O(g²)', growth: false,
      cost: 'g is the goal, s the number of sides, r the number of rounds. One table takes up to 400,000 steps. The rarer it is to reach the goal without a wave, the more rounds: with six waves on twelve sides and the goal 40 it can be 40,000.',
      idea: [
        'Without the wave no position ever comes back: a 0 adds 1 cm to a tower, and stopping adds the bucket. So go through the pairs of towers **from the largest sum down**, and through the bucket from full to empty. Everything a position needs is there already.',
        'The wave leads to one single position, a new game at 0 against 0. Say the one who begins it wins with the chance **x**. Then the wave is worth 1 - x to the one who threw it, because the other one begins.',
        'Nobody knows x. So guess 0.5 and fill the table. What stands at 0 against 0 afterwards is a better guess. Put it in, fill the table again, and go on until nothing changes.',
      ],
      right: 'For a fixed x the table is right, since each position is decided with values that are final. The true x is the one that gives itself back. If the guess is wrong by e, the result is wrong by at most q · e, where q is the chance that a wave comes before the end. q is less than 1, so the error shrinks in every round.',
      use: 'When new beginnings are rare. Then a few rounds do, and the code is the shortest.',
      views: { table: TABLE, die: DIE },
      *steps({ goal, die, own, other }) {
        let x = 0.5
        const first = table(goal, die, x), g = goal - 1, blank = first.chance.map((r) => r.map(() => 0)), S = sides(die), w = die.filter((d) => d < 0).length
        yield { at: 'guess', say: 'How good is it to begin a new game? Nobody knows yet, so guess a chance of 0.5.', vars: { x }, table: field(goal, blank, {}, 2 * goal), die: S }
        yield { at: ['order', 'fixed'], say: `Begin with the largest sum, ${g} against ${g}. Every side wins there${w ? ', except for the wave. It is worth 1 - x' : ''}. That makes ${long(first.chance[g][g])}.`, vars: { x }, table: field(goal, first.chance, { now: inside(goal, [[g, g]]) }, 2 * g), die: S }
        const k = die.find((d) => d > 0 && own + d < goal)
        if (k) {
          const { again, stop } = first.turn(own, other), good = stop[k] > again[k], to = [other, own + k]
          yield { at: ['order', 'stop'], say: `At ${own} against ${other} with ${k} cm in the bucket: throwing again gives ${long(again[k])}. Stopping gives 1 minus her chance, ${long(stop[k])}. So ${good ? 'stop' : 'throw again'}.`, vars: { x }, table: field(goal, first.chance, { now: inside(goal, [[own, other]]), ...(to[0] === own && to[1] === other ? {} : { pair: inside(goal, [to]) }) }, own + other), die: S }
        }
        let round = 0
        for (;;) {
          round++
          const t = table(goal, die, x), y = t.x, done = Math.abs(y - x) < 1e-9
          if (done) { yield { at: 'end', say: `After ${round} ${round === 1 ? 'round' : 'rounds'} the same comes out as was put in. So x is ${long(x)}, and at ${own} against ${other} stands ${long(t.chance[own][other])}. Return that.`, vars: { x: long(x) }, table: field(goal, t.chance, { good: inside(goal, [[own, other]]) }), die: S }; return t.chance[own][other] }
          if (round < 6) yield { at: ['out', 'again'], say: `Round ${round}: x = ${long(x)} goes in, and ${long(y)} comes out at 0 against 0. ${round < 5 ? 'Put that in.' : 'Go on like this.'}`, vars: { x: long(y) }, table: field(goal, t.chance, { now: inside(goal, [[0, 0]]) }), die: S }
          x = y
        }
      },
      code: {
        python: `
def fill(goal, die, x):
    adds = [d for d in die if d > 0]
    zeros, waves = die.count(0), die.count(-1)
    chance = [[0.0] * goal for _ in range(goal)]
    for total in range(2 * goal - 2, -1, -1):        #@ order
        for a in range(max(0, total - goal + 1), min(goal, total + 1)):
            b, room = total - a, goal - a
            tipped = 1 - chance[b][a + 1] if room > 1 else 1.0
            fixed = zeros * tipped + waves * (1 - x)     #@ fixed
            best = [1.0] * (goal + 12)       # bucket k, 1 from the goal on
            for k in range(room - 1, 0, -1):
                again = (fixed + sum([best[k + d] for d in adds])) / len(die)
                best[k] = max(again, 1 - chance[b][a + k])   #@ stop
            chance[a][b] = (fixed + sum([best[d] for d in adds])) / len(die)
    return chance


def win_chance(goal, die, own, other):
    x = 0.5                                          #@ guess
    while True:
        chance = fill(goal, die, x)
        result = chance[0][0]                        #@ out
        if abs(result - x) < 1e-9:
            return chance[own][other]                #@ end
        x = result                                   #@ again
`,
        js: `
function fill(goal, die, x) {
  const adds = die.filter((d) => d > 0), sides = die.length;
  const zeros = die.filter((d) => d === 0).length, waves = sides - adds.length - zeros;
  const chance = Array.from({ length: goal }, () => new Array(goal).fill(0));
  for (let total = 2 * goal - 2; total >= 0; total--) {   //@ order
    for (let a = Math.max(0, total - goal + 1); a <= Math.min(goal - 1, total); a++) {
      const b = total - a, room = goal - a;
      const tipped = room > 1 ? 1 - chance[b][a + 1] : 1;
      const fixed = zeros * tipped + waves * (1 - x);     //@ fixed
      const best = new Array(goal + 12).fill(1);   // bucket k, 1 from the goal on
      const again = (k) => adds.reduce((sum, d) => sum + best[k + d], fixed) / sides;
      for (let k = room - 1; k > 0; k--) {
        best[k] = Math.max(again(k), 1 - chance[b][a + k]);   //@ stop
      }
      chance[a][b] = again(0);
    }
  }
  return chance;
}

function winChance(goal, die, own, other) {
  let x = 0.5;                                       //@ guess
  for (;;) {
    const chance = fill(goal, die, x);
    const result = chance[0][0];                     //@ out
    if (Math.abs(result - x) < 1e-9) return chance[own][other];   //@ end
    x = result;                                      //@ again
  }
}
`,
        java: `
class Solution {
  static double[][] fill(int goal, int[] die, double x) {
    int zeros = 0, waves = 0;
    for (int d : die) {
      if (d == 0) zeros++;
      if (d < 0) waves++;
    }
    double[][] chance = new double[goal][goal];
    for (int total = 2 * goal - 2; total >= 0; total--) {   //@ order
      for (int a = Math.max(0, total - goal + 1); a <= Math.min(goal - 1, total); a++) {
        int b = total - a, room = goal - a;
        double tipped = room > 1 ? 1 - chance[b][a + 1] : 1;
        double fixed = zeros * tipped + waves * (1 - x);    //@ fixed
        double[] best = new double[room];   // the best with k in the bucket
        for (int k = room - 1; k >= 0; k--) {
          double sum = fixed;
          for (int d : die) {
            if (d > 0) sum += k + d >= room ? 1 : best[k + d];
          }
          best[k] = sum / die.length;
          if (k > 0) best[k] = Math.max(best[k], 1 - chance[b][a + k]);   //@ stop
        }
        chance[a][b] = best[0];
      }
    }
    return chance;
  }

  static double winChance(int goal, int[] die, int own, int other) {
    double x = 0.5;                                  //@ guess
    while (true) {
      double[][] chance = fill(goal, die, x);
      double result = chance[0][0];                  //@ out
      if (Math.abs(result - x) < 1e-9) return chance[own][other];   //@ end
      x = result;                                    //@ again
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

vector<vector<double>> fillTable(int goal, const vector<int>& die, double x) {
  const auto zeros = count(die.begin(), die.end(), 0);
  const auto waves = count(die.begin(), die.end(), -1);
  vector<vector<double>> chance(goal, vector<double>(goal));
  for (int total = 2 * goal - 2; total >= 0; total--) {   //@ order
    for (int a = max(0, total - goal + 1); a <= min(goal - 1, total); a++) {
      const int b = total - a, room = goal - a;
      const double tipped = room > 1 ? 1 - chance[b][a + 1] : 1;
      const double fixed = zeros * tipped + waves * (1 - x);   //@ fixed
      vector<double> best(room);   // the best with k in the bucket
      for (int k = room - 1; k >= 0; k--) {
        double sum = fixed;
        for (int d : die) {
          if (d > 0) sum += k + d >= room ? 1 : best[k + d];
        }
        best[k] = sum / die.size();
        if (k > 0) best[k] = max(best[k], 1 - chance[b][a + k]);   //@ stop
      }
      chance[a][b] = best[0];
    }
  }
  return chance;
}

double winChance(int goal, const vector<int>& die, int own, int other) {
  double x = 0.5;                                    //@ guess
  while (true) {
    const auto chance = fillTable(goal, die, x);
    const double result = chance[0][0];              //@ out
    if (abs(result - x) < 1e-9) return chance[own][other];   //@ end
    x = result;                                      //@ again
  }
}
`,
      },
    },
    {
      id: 'halve-the-guess',
      name: 'Halve the range of the guess',
      time: 'O(h · g³ · s)', space: 'O(g²)', growth: false,
      cost: 'g is the goal, s the number of sides, h the number of halvings: 30 until the range is shorter than a billionth. The die makes no difference to that. Together at most 12 million steps.',
      idea: [
        'One table shows more than a better guess. It also shows **on which side the truth lies**. If more comes out at 0 against 0 than was put in, the guess was too small. If less comes out, it was too large.',
        'So x lies between 0 and 1, and every table halves the range. After 30 halvings it is known to a billionth. Then fill the table a last time and read off the position that was asked for.',
      ],
      right: 'If the guess grows by e, the result changes by less than e, because it counts only in games with a wave. So the result minus the guess always falls while the guess grows. It is at least 0 at the guess 0 and at most 0 at the guess 1, so it is 0 at exactly one place, and its sign tells on which side of it you are.',
      use: 'As the safe way. It needs the same number of rounds for every die, and it works whenever “too large” and “too small” can be told apart.',
      views: { range: { type: 'line', label: 'where x can be, in thousandths' }, table: TABLE },
      *steps({ goal, die, own, other }) {
        let low = 0, high = 1
        const line = (x) => ({ from: 0, to: 1000, points: x === undefined ? [] : [Math.round(x * 1000)], span: { possible: [Math.round(low * 1000), Math.round(high * 1000)] } })
        yield { at: 'guess', say: 'x is the chance to win a new game for the one who begins it. It lies somewhere between 0 and 1.', vars: { low, high }, range: line(), table: field(goal, table(goal, die, 0.5).chance, {}, 2 * goal) }
        for (let n = 1; high - low > 1e-9; n++) {
          const x = (low + high) / 2, t = table(goal, die, x), up = t.x > x, before = line(x)
          if (up) low = x; else high = x
          if (n < 8) yield { at: ['out', up ? 'up' : 'down'], say: `Put in ${long(x)}, and ${long(t.x)} comes out. That is ${up ? 'more, so x is larger' : t.x === x ? 'the same, so x is not larger' : 'less, so x is smaller'}.`, vars: { low: long(low), high: long(high) }, range: { ...before }, table: field(goal, t.chance, { now: inside(goal, [[0, 0]]) }) }
        }
        const t = table(goal, die, low)
        yield { at: 'end', say: `After 30 halvings x is ${long(low)}. In the table for it ${own} against ${other} has ${long(t.chance[own][other])}. Return that.`, vars: { low: long(low), high: long(high) }, range: line(low), table: field(goal, t.chance, { good: inside(goal, [[own, other]]) }) }
        return t.chance[own][other]
      },
      code: {
        python: `
def fill(goal, die, x):
    adds = [d for d in die if d > 0]
    zeros, waves = die.count(0), die.count(-1)
    chance = [[0.0] * goal for _ in range(goal)]
    for total in range(2 * goal - 2, -1, -1):
        for a in range(max(0, total - goal + 1), min(goal, total + 1)):
            b, room = total - a, goal - a
            tipped = 1 - chance[b][a + 1] if room > 1 else 1.0
            fixed = zeros * tipped + waves * (1 - x)
            best = [1.0] * (goal + 12)       # bucket k, 1 from the goal on
            for k in range(room - 1, 0, -1):
                again = (fixed + sum([best[k + d] for d in adds])) / len(die)
                best[k] = max(again, 1 - chance[b][a + k])
            chance[a][b] = (fixed + sum([best[d] for d in adds])) / len(die)
    return chance


def win_chance(goal, die, own, other):
    low, high = 0.0, 1.0                             #@ guess
    while high - low > 1e-9:
        x = (low + high) / 2
        if fill(goal, die, x)[0][0] > x:             #@ out
            low = x                                  #@ up
        else:
            high = x                                 #@ down
    return fill(goal, die, low)[own][other]          #@ end
`,
        js: `
function fill(goal, die, x) {
  const adds = die.filter((d) => d > 0), sides = die.length;
  const zeros = die.filter((d) => d === 0).length, waves = sides - adds.length - zeros;
  const chance = Array.from({ length: goal }, () => new Array(goal).fill(0));
  for (let total = 2 * goal - 2; total >= 0; total--) {
    for (let a = Math.max(0, total - goal + 1); a <= Math.min(goal - 1, total); a++) {
      const b = total - a, room = goal - a;
      const tipped = room > 1 ? 1 - chance[b][a + 1] : 1;
      const fixed = zeros * tipped + waves * (1 - x);
      const best = new Array(goal + 12).fill(1);   // bucket k, 1 from the goal on
      const again = (k) => adds.reduce((sum, d) => sum + best[k + d], fixed) / sides;
      for (let k = room - 1; k > 0; k--) {
        best[k] = Math.max(again(k), 1 - chance[b][a + k]);
      }
      chance[a][b] = again(0);
    }
  }
  return chance;
}

function winChance(goal, die, own, other) {
  let low = 0, high = 1;                             //@ guess
  while (high - low > 1e-9) {
    const x = (low + high) / 2;
    if (fill(goal, die, x)[0][0] > x) {              //@ out
      low = x;                                       //@ up
    } else {
      high = x;                                      //@ down
    }
  }
  return fill(goal, die, low)[own][other];           //@ end
}
`,
        java: `
class Solution {
  static double[][] fill(int goal, int[] die, double x) {
    int zeros = 0, waves = 0;
    for (int d : die) {
      if (d == 0) zeros++;
      if (d < 0) waves++;
    }
    double[][] chance = new double[goal][goal];
    for (int total = 2 * goal - 2; total >= 0; total--) {
      for (int a = Math.max(0, total - goal + 1); a <= Math.min(goal - 1, total); a++) {
        int b = total - a, room = goal - a;
        double tipped = room > 1 ? 1 - chance[b][a + 1] : 1;
        double fixed = zeros * tipped + waves * (1 - x);
        double[] best = new double[room];   // the best with k in the bucket
        for (int k = room - 1; k >= 0; k--) {
          double sum = fixed;
          for (int d : die) {
            if (d > 0) sum += k + d >= room ? 1 : best[k + d];
          }
          best[k] = sum / die.length;
          if (k > 0) best[k] = Math.max(best[k], 1 - chance[b][a + k]);
        }
        chance[a][b] = best[0];
      }
    }
    return chance;
  }

  static double winChance(int goal, int[] die, int own, int other) {
    double low = 0, high = 1;                        //@ guess
    while (high - low > 1e-9) {
      double x = (low + high) / 2;
      if (fill(goal, die, x)[0][0] > x) {            //@ out
        low = x;                                     //@ up
      } else {
        high = x;                                    //@ down
      }
    }
    return fill(goal, die, low)[own][other];         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

vector<vector<double>> fillTable(int goal, const vector<int>& die, double x) {
  const auto zeros = count(die.begin(), die.end(), 0);
  const auto waves = count(die.begin(), die.end(), -1);
  vector<vector<double>> chance(goal, vector<double>(goal));
  for (int total = 2 * goal - 2; total >= 0; total--) {
    for (int a = max(0, total - goal + 1); a <= min(goal - 1, total); a++) {
      const int b = total - a, room = goal - a;
      const double tipped = room > 1 ? 1 - chance[b][a + 1] : 1;
      const double fixed = zeros * tipped + waves * (1 - x);
      vector<double> best(room);   // the best with k in the bucket
      for (int k = room - 1; k >= 0; k--) {
        double sum = fixed;
        for (int d : die) {
          if (d > 0) sum += k + d >= room ? 1 : best[k + d];
        }
        best[k] = sum / die.size();
        if (k > 0) best[k] = max(best[k], 1 - chance[b][a + k]);
      }
      chance[a][b] = best[0];
    }
  }
  return chance;
}

double winChance(int goal, const vector<int>& die, int own, int other) {
  double low = 0, high = 1;                          //@ guess
  while (high - low > 1e-9) {
    const double x = (low + high) / 2;
    if (fillTable(goal, die, x)[0][0] > x) {         //@ out
      low = x;                                       //@ up
    } else {
      high = x;                                      //@ down
    }
  }
  return fillTable(goal, die, low)[own][other];      //@ end
}
`,
      },
    },
    {
      id: 'follow-the-line',
      name: 'Draw a line through two results',
      time: 'O(p · g³ · s)', space: 'O(g²)', growth: false,
      cost: 'g is the goal, s the number of sides, p the number of tables. 3 to 5 tables were enough for 30,000 dice by chance with goals up to 40. Together that is about 2 million steps.',
      idea: [
        'As long as all decisions stay the same, the result is a **straight line** in the guess: every game ends without a wave, or the first wave is worth 1 - x to one of the two. Only where a decision changes does the line bend.',
        'So fill the table for two guesses. They give two points, and the line through them says where guess and result would be equal. That is the next guess. Its table gives a new point, and the line is drawn again through the last two.',
        'As soon as both points lie on the same straight piece as the truth, the next guess is exact.',
      ],
      right: [
        'If the result equals the guess, the table contradicts itself nowhere, so it is the true one. That is tested at the end, and a wrong value never gets out. There is only one such x, because the result changes by less than the guess.',
        'The slope of the line is between -1 and 1, so 1 minus the slope is never 0. Each straight piece belongs to one way to decide. Near the truth the decisions no longer change, and there the line hits at once.',
      ],
      use: 'When filling the table is expensive. The same trick helps with every circle that hangs on a single unknown number.',
      views: { tries: { type: 'grid', look: 'table', label: 'in ten-thousandths: guess, result, difference' }, table: TABLE },
      *steps({ goal, die, own, other }) {
        const rows = [], first = table(goal, die, 0.5), unit = (v) => Math.round(v * 10000)
        let x0 = 0.5, y0 = first.x, x = y0
        const tries = (tone) => ({ rows: rows.map((r) => [...r]), left: rows.map((_, i) => `${i + 1}`), tone: { [tone]: upTo(3).map((c) => [rows.length - 1, c]) } }), put = (a, b) => rows.push([unit(a), unit(b), unit(b) - unit(a)]), gap = (i) => rows.at(i)[2]
        put(x0, y0)
        yield { at: 'guess', say: `Guess 0.5 and fill the table. At 0 against 0 stands ${long(y0)}, which is ${Math.abs(gap(-1))} ten-thousandths ${gap(-1) < 0 ? 'less' : 'more'}. The true x has the difference 0.`, vars: { x0, y0: long(y0) }, tries: tries('now'), table: field(goal, first.chance, { now: inside(goal, [[0, 0]]) }) }
        yield { at: 'second', say: `A second point is needed for a line. Take the result as the next guess, ${long(x)}.`, vars: { x0, y0: long(y0), x: long(x) }, tries: tries('kept'), table: field(goal, first.chance, {}) }
        for (;;) {
          const t = table(goal, die, x), y = t.x
          put(x, y)
          if (Math.abs(y - x) < 1e-9) { yield { at: ['out', 'end'], say: `${long(x)} goes in, and the same comes out. So this table is the true one. At ${own} against ${other} it has ${long(t.chance[own][other])}. Return that.`, vars: { x: long(x), y: long(y) }, tries: tries('good'), table: field(goal, t.chance, { good: inside(goal, [[own, other]]) }) }; return t.chance[own][other] }
          const s = (y - y0) / (x - x0), next = x + (y - x) / (1 - s), way = (v) => `${v < 0 ? 'fell' : 'rose'} by ${Math.abs(v)}`
          yield { at: ['out', 'line'], say: `The guess ${way(rows.at(-1)[0] - rows.at(-2)[0])}, and the difference ${way(gap(-1) - gap(-2))} to ${gap(-1)}. If it goes on evenly like this, the difference is 0 at ${long(next)}.`, vars: { x: long(x), y: long(y) }, tries: tries('now'), table: field(goal, t.chance, { now: inside(goal, [[0, 0]]) }) }
          x0 = x; y0 = y; x = next
        }
      },
      code: {
        python: `
def fill(goal, die, x):
    adds = [d for d in die if d > 0]
    zeros, waves = die.count(0), die.count(-1)
    chance = [[0.0] * goal for _ in range(goal)]
    for total in range(2 * goal - 2, -1, -1):
        for a in range(max(0, total - goal + 1), min(goal, total + 1)):
            b, room = total - a, goal - a
            tipped = 1 - chance[b][a + 1] if room > 1 else 1.0
            fixed = zeros * tipped + waves * (1 - x)
            best = [1.0] * (goal + 12)       # bucket k, 1 from the goal on
            for k in range(room - 1, 0, -1):
                again = (fixed + sum([best[k + d] for d in adds])) / len(die)
                best[k] = max(again, 1 - chance[b][a + k])
            chance[a][b] = (fixed + sum([best[d] for d in adds])) / len(die)
    return chance


def win_chance(goal, die, own, other):
    x0 = 0.5                                         #@ guess
    y0 = fill(goal, die, x0)[0][0]                   #@ guess
    x = y0                                           #@ second
    while True:
        chance = fill(goal, die, x)
        y = chance[0][0]                             #@ out
        if abs(y - x) < 1e-9:
            return chance[own][other]                #@ end
        slope = (y - y0) / (x - x0)                  #@ line
        x0, y0 = x, y
        x += (y - x) / (1 - slope)                   #@ line
`,
        js: `
function fill(goal, die, x) {
  const adds = die.filter((d) => d > 0), sides = die.length;
  const zeros = die.filter((d) => d === 0).length, waves = sides - adds.length - zeros;
  const chance = Array.from({ length: goal }, () => new Array(goal).fill(0));
  for (let total = 2 * goal - 2; total >= 0; total--) {
    for (let a = Math.max(0, total - goal + 1); a <= Math.min(goal - 1, total); a++) {
      const b = total - a, room = goal - a;
      const tipped = room > 1 ? 1 - chance[b][a + 1] : 1;
      const fixed = zeros * tipped + waves * (1 - x);
      const best = new Array(goal + 12).fill(1);   // bucket k, 1 from the goal on
      const again = (k) => adds.reduce((sum, d) => sum + best[k + d], fixed) / sides;
      for (let k = room - 1; k > 0; k--) {
        best[k] = Math.max(again(k), 1 - chance[b][a + k]);
      }
      chance[a][b] = again(0);
    }
  }
  return chance;
}

function winChance(goal, die, own, other) {
  let x0 = 0.5;                                      //@ guess
  let y0 = fill(goal, die, x0)[0][0];                //@ guess
  let x = y0;                                        //@ second
  for (;;) {
    const chance = fill(goal, die, x);
    const y = chance[0][0];                          //@ out
    if (Math.abs(y - x) < 1e-9) return chance[own][other];   //@ end
    const slope = (y - y0) / (x - x0);               //@ line
    x0 = x;
    y0 = y;
    x += (y - x) / (1 - slope);                      //@ line
  }
}
`,
        java: `
class Solution {
  static double[][] fill(int goal, int[] die, double x) {
    int zeros = 0, waves = 0;
    for (int d : die) {
      if (d == 0) zeros++;
      if (d < 0) waves++;
    }
    double[][] chance = new double[goal][goal];
    for (int total = 2 * goal - 2; total >= 0; total--) {
      for (int a = Math.max(0, total - goal + 1); a <= Math.min(goal - 1, total); a++) {
        int b = total - a, room = goal - a;
        double tipped = room > 1 ? 1 - chance[b][a + 1] : 1;
        double fixed = zeros * tipped + waves * (1 - x);
        double[] best = new double[room];   // the best with k in the bucket
        for (int k = room - 1; k >= 0; k--) {
          double sum = fixed;
          for (int d : die) {
            if (d > 0) sum += k + d >= room ? 1 : best[k + d];
          }
          best[k] = sum / die.length;
          if (k > 0) best[k] = Math.max(best[k], 1 - chance[b][a + k]);
        }
        chance[a][b] = best[0];
      }
    }
    return chance;
  }

  static double winChance(int goal, int[] die, int own, int other) {
    double x0 = 0.5;                                 //@ guess
    double y0 = fill(goal, die, x0)[0][0];           //@ guess
    double x = y0;                                   //@ second
    while (true) {
      double[][] chance = fill(goal, die, x);
      double y = chance[0][0];                       //@ out
      if (Math.abs(y - x) < 1e-9) return chance[own][other];   //@ end
      double slope = (y - y0) / (x - x0);            //@ line
      x0 = x;
      y0 = y;
      x += (y - x) / (1 - slope);                    //@ line
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

vector<vector<double>> fillTable(int goal, const vector<int>& die, double x) {
  const auto zeros = count(die.begin(), die.end(), 0);
  const auto waves = count(die.begin(), die.end(), -1);
  vector<vector<double>> chance(goal, vector<double>(goal));
  for (int total = 2 * goal - 2; total >= 0; total--) {
    for (int a = max(0, total - goal + 1); a <= min(goal - 1, total); a++) {
      const int b = total - a, room = goal - a;
      const double tipped = room > 1 ? 1 - chance[b][a + 1] : 1;
      const double fixed = zeros * tipped + waves * (1 - x);
      vector<double> best(room);   // the best with k in the bucket
      for (int k = room - 1; k >= 0; k--) {
        double sum = fixed;
        for (int d : die) {
          if (d > 0) sum += k + d >= room ? 1 : best[k + d];
        }
        best[k] = sum / die.size();
        if (k > 0) best[k] = max(best[k], 1 - chance[b][a + k]);
      }
      chance[a][b] = best[0];
    }
  }
  return chance;
}

double winChance(int goal, const vector<int>& die, int own, int other) {
  double x0 = 0.5;                                   //@ guess
  double y0 = fillTable(goal, die, x0)[0][0];        //@ guess
  double x = y0;                                     //@ second
  while (true) {
    const auto chance = fillTable(goal, die, x);
    const double y = chance[0][0];                   //@ out
    if (abs(y - x) < 1e-9) return chance[own][other];   //@ end
    const double slope = (y - y0) / (x - x0);        //@ line
    x0 = x;
    y0 = y;
    x += (y - x) / (1 - slope);                      //@ line
  }
}
`,
      },
    },
  ],
  wrong: [
    ['Never stops', { best: 'again(k)' }],
    ['Always stops after one throw', { best: '1 - chance[b][a + k]' }],
    ['Stops when the average says so', { best: '(adds.reduce((s, d) => s + d, 0) > zeros * (k - 1) + waves * (a + k) ? again(k) : 1 - chance[b][a + k])' }],
    ['Treats the wave like a 0', { fixed: '(zeros + waves) * tipped' }],
    ['The same one begins after the wave', { fixed: 'zeros * tipped + waves * x' }],
    ['Takes one half for a new game', { ends: 'return chance[own][other];' }],
    ['Ends the rounds too early', { ends: 'if (Math.abs(y - x) < 1e-3) return chance[own][other];\n    x = y;' }],
    ['Returns the chance of a new game', { out: 'y' }],
  ].map(([name, { best = 'Math.max(again(k), 1 - chance[b][a + k])', fixed = 'zeros * tipped + waves * (1 - x)', out = 'chance[own][other]', ends }]) => ({
    name,
    js: `
function winChance(goal, die, own, other) {
  const adds = die.filter((d) => d > 0), sides = die.length;
  const zeros = die.filter((d) => d === 0).length, waves = sides - adds.length - zeros;
  const fill = (x) => {
    const chance = Array.from({ length: goal }, () => new Array(goal).fill(0));
    for (let total = 2 * goal - 2; total >= 0; total--) {
      for (let a = Math.max(0, total - goal + 1); a <= Math.min(goal - 1, total); a++) {
        const b = total - a, room = goal - a, best = new Array(goal + 12).fill(1);
        const tipped = room > 1 ? 1 - chance[b][a + 1] : 1, fixed = ${fixed};
        const again = (k) => adds.reduce((sum, d) => sum + best[k + d], fixed) / sides;
        for (let k = room - 1; k > 0; k--) best[k] = ${best};
        chance[a][b] = again(0);
      }
    }
    return chance;
  };
  let x0 = 0.5, y0 = fill(x0)[0][0], x = ${ends ? 'x0' : 'y0'};
  for (;;) {
    const chance = fill(x), y = chance[0][0];
    ${ends ?? `if (Math.abs(y - x) < 1e-9) return ${out};
    const slope = (y - y0) / (x - x0);
    x0 = x;
    y0 = y;
    x += (y - x) / (1 - slope);`}
  }
}
`,
  })),
  mistakes: [
    { title: 'Stopping at a fixed sum', text: 'To stop when the next throw brings nothing on average is a good rule for many points. But here only winning counts. If your sister is close to the goal, go on. If you are far ahead, stop earlier.', wrong: 'Stops when the average says so', shows: { goal: 8, die: [2, 0, 0, -1], own: 1, other: 7 } },
    { title: 'Giving the new game one half', text: 'The one who begins has an advantage. With a low goal it is large, and then 0.5 is a poor value for a new game. The table has to fit itself.', wrong: 'Takes one half for a new game', shows: { goal: 3, die: [2, 1, -1], own: 0, other: 1 } },
    { title: 'Letting the wrong one begin', text: 'The wave ends your turn. So your sister begins the new game, and your chance in it is 1 - x and not x.', wrong: 'The same one begins after the wave', shows: { goal: 4, die: [1, 2, -1], own: 2, other: 1 } },
    { title: 'Ending the rounds when little changes', text: 'With many waves each round comes only a small step nearer. The change is about as large as the error that is left, so a change of one thousandth is far too much for an answer that has to be right to one millionth.', wrong: 'Ends the rounds too early', shows: { goal: 5, die: [1, 2, -1, -1], own: 4, other: 4 } },
    { title: 'Sorting the positions by your own tower', text: 'After your turn the roles change, so the pair 2 against 5 needs the pair 5 against 4. Only the sum of both towers is sure to grow. Fill the table by the sum.' },
  ],
  questions: [
    { q: 'Why is there no circle without the wave?', a: 'Because every turn adds something: a 0 leaves 1 cm, and stopping adds the bucket, which holds at least 1 cm after the first throw. If a 0 left nothing, both could throw it in turn and come back to the same pair. Then each pair would have a small circle of its own.' },
    { q: 'What changes if the wave takes only my own tower?', a: 'Then it leads to many different pairs, such as 5 against 0, and each of them is an unknown number. One guess is no longer enough. You would guess a whole row of numbers and improve them together, round after round.' },
    { q: 'Is it ever right to stop if the die has no zero?', a: 'The wave takes the tower as well as the bucket, so stopping protects nothing. It only gives your sister the next throw. For more than 100,000 dice without a zero we looked at every position, and stopping was never better.' },
    { q: 'How can one see that the answer is right?', a: 'Put it in again: the table has to return its own guess. And play some hundred thousand games by chance with the decisions from the table. Their average has to come close.' },
    { q: 'Can the first player be at a disadvantage?', a: 'In this game the chance at 0 against 0 was never below one half for 185,000 dice that we tried. With a high goal and many waves it comes very close to one half, as somebody begins anew all the time.' },
  ],
  related: ['roll-on-or-stop', 'game-that-may-go-on-forever', 'value-of-a-game-tree', 'chance-to-stop-within-a-range'],
}
