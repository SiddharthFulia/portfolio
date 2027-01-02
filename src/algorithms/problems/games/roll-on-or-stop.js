const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const three = (x) => x.toFixed(3)
const TABLE = { type: 'grid', label: 'chance at the start of a turn, own points left' }
const TURN = { type: 'row', label: 'chance by the sum of the turn, blue: stop' }
const table = (goal, start, tone = {}) => ({ rows: start.map((r) => r.map((x) => (x === undefined ? '' : x.toFixed(2)))), top: upTo(goal).map(String), left: upTo(goal).map(String), tone })
const SCORE = { type: 'grid', label: 'points' }
const score = (you, other, sum, tone = {}) => ({ rows: [[String(you), sum === undefined ? '' : String(sum)], [String(other), '']], top: ['saved', 'turn'], left: ['you', 'other'], tone })
// One turn of the player with i points against j. `back` is the chance of the other one if this turn brings nothing
const turnOf = (goal, sides, start, i, j, back) => {
  const value = Array(goal - i + sides).fill(1), slope = Array(goal - i + sides).fill(0), stops = []
  for (let k = goal - i - 1; k >= 0; k--) {
    let v = 1 - back, s = -1
    for (let r = 2; r <= sides; r++) { v += value[k + r]; s += slope[k + r] }
    v /= sides; s /= sides
    if (k && 1 - start[j][i + k] > v) { v = 1 - start[j][i + k]; s = 0; stops.push(k) }
    value[k] = v; slope[k] = s
  }
  return { v: value[0], s: slope[0], value: value.slice(0, goal - i), stops }
}
const turnRow = (t) => ({ cells: t.value.map((x) => x.toFixed(2)), tone: { pair: t.stops } })
const pairsFrom = (goal, least) => { const out = []; for (let total = 2 * goal - 2; total >= least; total--) for (let i = Math.max(0, total - goal + 1); 2 * i <= total; i++) out.push([i, total - i]); return out }
const pairSaid = (i, j) => (i === j ? `Both have ${i}` : `${i} against ${j} points`)

export default {
  rank: 23028,
  title: 'Roll on or stop',
  also: ['dice game pig', 'push your luck', 'optimal strategy for a dice race', 'value iteration', 'probability with cycles in the states'],
  level: 'hard',
  sections: ['dp-advanced'],
  parts: { games: 'score-and-chance' },
  tags: ['probability', 'dynamic programming', 'game theory'],
  topics: [],
  about: 'Throw the die once more or save the points? A 1 takes the whole turn away. Work out your chance to win when both play their best.',

  task: [
    'Rain drums on the tent, and two campers have one die with the numbers 1 to `sides`. Whoever is first to have `goal` points wins. They take turns.',
    'In a turn you throw the die at least once, and then as often as you like. The numbers are added up. After each throw you may **stop**: then the sum is saved and the other one’s turn begins. If a **1** comes up, the turn ends at once, and its whole sum is lost. What was saved before stays. As soon as the saved points and the sum of the turn reach the goal together, the game is won.',
    'You have saved `own` points, the other one `other`, and your turn begins. Both always do what gives them the best chance. Return your chance to win as a number from 0 to 1. The answer counts as right if it is off by one millionth at most.',
  ],
  call: {
    name: 'chanceToWin',
    takes: {
      goal: { type: 'int', label: 'Points to win', min: 1, max: 100, most: 6 },
      sides: { type: 'int', label: 'Sides of the die', min: 2, max: 20, most: 20 },
      own: { type: 'int', label: 'Your points', min: 0, max: 99, most: 5 },
      other: { type: 'int', label: 'Points of the other one', min: 0, max: 99, most: 5 },
    },
    gives: 'double',
    valid: ({ goal, own, other }) => (own >= goal || other >= goal ? 'Nobody may have reached the goal yet.' : undefined),
  },
  examples: [
    { in: { goal: 6, sides: 2, own: 0, other: 4 }, out: 2 / 9, why: 'The other one needs a single 2. So you do not stop before you have 6 points, which takes three good throws. Your chance is 2/9 = 0.222…' },
    { in: { goal: 2, sides: 6, own: 0, other: 0 }, out: 6 / 7, why: 'Any number but 1 wins at once. After a 1 the other one is in your place, so p = 5/6 + 1/6 · (1 − p). That gives p = 6/7 = 0.857…' },
    { in: { goal: 6, sides: 2, own: 0, other: 0 }, out: 6 / 11, why: 'Here you do stop when the sum is 4, because the other one still has nothing. Who begins has the better chance: 6/11 = 0.545…' },
  ],
  limits: [
    { is: '`goal` from 1 to 100', so: 'With the points of both and the sum of the turn there are about 505,000 positions. Going through all of them hundreds of times takes too long in Python.' },
    { is: '`sides` from 2 to 20', so: 'With two sides it is a coin. Adding up 20 cases for each position is not needed, as neighbours share nearly all of them.' },
  ],
  hints: [
    'Describe a position by three numbers: the points of the one to move, those of the other one, and the sum of the turn. Write the chance for “throw” and for “stop” with the chances of other positions.',
    'A 1 at the start of a turn leads to the other one with the same points, and their 1 leads back to you. So the chance depends on itself. Which positions are joined in such a circle, and which ones are settled before?',
    'Saved points never get fewer. So go through the pairs of points from the highest total down. Then only two unknown numbers are left at a time: your chance with i against j, and the other one’s with j against i.',
  ],
  asks: {
    views: { score: SCORE },
    *steps() {
      const show = (say, ...x) => ({ say, score: score(...x) })
      yield show('The goal is 6, and the die has only the sides 1 and 2. You have 0 points, the other one has 4. Your turn.', 0, 4, 0)
      yield show('You throw a 2 and a 2. That makes 4 in this turn, but nothing is saved yet.', 0, 4, 4, { now: [[0, 1]] })
      yield show('If a 1 comes next, the 4 points are gone and the other one begins.', 0, 4, 0, { bad: [[0, 1]] })
      yield show('If you stop, you have 4 saved. But then the other one wins with two chances out of three.', 4, 4, 0, { pair: [[0, 0]] })
      yield show('So throw again. Every second time a 2 comes, and you win at once.', 0, 4, 6, { good: [[0, 1]] })
      yield show('With 0 points for the other one it would be better to stop at 4. So the best choice depends on both scores.', 4, 0, 0, { pair: [[0, 0], [1, 0]] })
    },
  },
  hidden: [
    { name: 'One point is enough', in: { goal: 1, sides: 2, own: 0, other: 0 }, breaks: 'Counting a 1 as a point. Also here it only ends the turn, so the 2 decides and the chance is 2/3.' },
    { name: 'Both need one good throw', in: { goal: 5, sides: 4, own: 4, other: 3 }, breaks: 'Taking one half for the chance after a 1. The other one is in the same place as you were, and that is worth 4/5.' },
    { name: 'You are far ahead', in: { goal: 6, sides: 2, own: 4, other: 0 }, breaks: 'Forgetting to exchange the scores when the turn goes over. Then the other one seems to have your points.', catches: ['Does not exchange the scores'] },
    { name: 'The other one is nearly there', in: { goal: 6, sides: 2, own: 0, other: 5 }, breaks: 'Saving points too early. They are worth little when the other one wins with the next good throw.', catches: ['Stops when a throw brings nothing on average'] },
    { name: 'Stopping just before the goal', in: { goal: 5, sides: 2, own: 0, other: 0 }, breaks: 'Throwing until the goal is reached. With a sum of 4 it is better to stop here, although one point is missing.', catches: ['Never stops'] },
    { name: 'A 1 on the first throw or later', in: { goal: 6, sides: 3, own: 1, other: 2 }, breaks: 'Saving the sum although a 1 came. Only what was saved in earlier turns stays.', catches: ['Keeps the sum after a 1'] },
    { name: 'A longer game with three sides', size: 20, make: (r, n) => ({ goal: n, sides: 3, own: 2, other: 0 }), breaks: 'Solving the equations once and going on. With the new chances another choice is better at some sums, so they have to be solved again.', catches: ['Solves the equations only once', 'Never stops'] },
    { name: 'Highest goal, six sides', size: 100, make: (r, n) => ({ goal: n, sides: 6, own: 0, other: 0 }), breaks: 'Going through all positions until nothing changes. That takes hundreds of rounds with half a million positions each.', catches: ['sweep-until-nothing-changes: python', 'Stops when a throw brings nothing on average', 'Never stops'], near: ['sweep-until-nothing-changes: js, java, cpp'] },
    { name: 'Highest goal, a coin', size: 100, make: (r, n) => ({ goal: n, sides: 2, own: 0, other: 0 }), breaks: 'Ending the rounds too early. With a coin a turn often brings nothing, so the chances settle slowly.', catches: ['sweep-until-nothing-changes: python', 'Solves the equations only once'], near: ['sweep-until-nothing-changes: js, java, cpp'] },
    { name: 'Most sides, one just before the goal', size: 100, make: (r, n) => ({ goal: n, sides: 20, own: 0, other: n - 1 }), breaks: 'Stopping at all. The other one wins with almost any throw, and with 20 sides each position has 20 cases to add up.', catches: ['sweep-until-nothing-changes: python'], near: ['sweep-until-nothing-changes: js, java, cpp'] },
    { name: 'Far ahead with the highest goal', size: 100, make: (r, n) => ({ goal: n, sides: 6, own: Math.floor(n * 0.7), other: Math.floor(n * 0.2) }), breaks: 'Stopping at 20 in any case. With 70 against 20 points it already pays to stop sooner, and the chance changes with it.', catches: ['Stops when a throw brings nothing on average', 'sweep-until-nothing-changes: python'], near: ['sweep-until-nothing-changes: js, java, cpp'] },
  ],
  random: (r, n) => {
    const goal = n ?? r.int(1, 6)
    return { goal, sides: n ? 6 : r.pick([2, 2, 2, 3, 4, 6]), own: r.int(0, goal - 1), other: r.int(0, goal - 1) }
  },
  worst: (n) => ({ goal: n, sides: 6, own: 0, other: 0 }),

  approaches: [
    {
      id: 'sweep-until-nothing-changes',
      name: 'Go through all positions until nothing changes',
      time: 'O(w · n³ · s)', space: 'O(n³)', growth: false,
      cost: 'n is the goal, s the number of sides, w the number of rounds. For a goal of 100 there are 505,000 positions, and it takes some 330 rounds until the numbers settle.',
      idea: [
        'Keep a chance for each position: i points of the one to move, j of the other one, and k, the sum of this turn. In the beginning all are 0.',
        'Go through all positions and work out each one anew. For “stop” it is 1 minus the chance of the other one, who then has j points against i + k. For “throw” take the average over all sides: with a 1 it is 1 minus the chance of the other one with j against i, otherwise the chance with the larger sum. Keep the better of the two.',
        'Each round makes the numbers better, because they rest on better ones. Stop when no chance has changed by more than a billionth.',
      ],
      right: 'The chances begin too low and never fall. After w rounds each one is at least the chance to win within about w throws and stops. As a game does not go on for ever, they come as close to the true values as you like. When a round changes next to nothing, all rules hold for all positions at the same time.',
      use: 'For any game with chance and circles, as long as the number of positions is small. It is the quickest one to write down.',
      views: { table: TABLE },
      *steps({ goal, sides, own, other }) {
        const chance = upTo(goal).map(() => upTo(goal).map(() => Array(goal + sides).fill(0)))
        for (let i = 0; i < goal; i++) for (let j = 0; j < goal; j++) for (let k = goal - i; k < goal + sides; k++) chance[i][j][k] = 1
        const now = () => table(goal, chance.map((r) => r.map((c) => c[0])), { now: [[own, other]] })
        yield { at: 'begin', say: 'All chances begin with 0. Only when the goal is reached, the chance is 1. The table shows the positions at the start of a turn.', vars: {}, table: now() }
        for (let change = 1, n = 1; change > 1e-9; n++) {
          change = 0
          for (let i = 0; i < goal; i++) for (let j = 0; j < goal; j++) for (let k = 0; k < goal - i; k++) {
            let best = 1 - chance[j][i][0]
            for (let r = 2; r <= sides; r++) best += chance[i][j][k + r]
            best /= sides
            if (k) best = Math.max(best, 1 - chance[j][i + k][0])
            change = Math.max(change, Math.abs(best - chance[i][j][k])); chance[i][j][k] = best
          }
          const last = change <= 1e-9
          if (n < 4 || last || [6, 10, 20, 50].includes(n)) yield { at: last ? 'settled' : ['throw', 'stop'], say: last ? `Round ${n}: nothing has changed by more than a billionth. The numbers have settled.` : `Round ${n}: every position is worked out anew. The largest change was ${three(change)}, and your chance stands at ${three(chance[own][other][0])}.`, vars: {}, table: now() }
        }
        yield { at: 'end', say: `With ${own} against ${other} points the chance is ${three(chance[own][other][0])}. Return it.`, vars: {}, table: table(goal, chance.map((r) => r.map((c) => c[0])), { good: [[own, other]] }) }
        return chance[own][other][0]
      },
      code: {
        python: `
def chance_to_win(goal, sides, own, other):
    # chance[i][j][k]: i points against j, and k is the sum of this turn
    chance = [[[0.0] * (goal - i) + [1.0] * sides for j in range(goal)]
              for i in range(goal)]                  #@ begin
    change = 1.0
    while change > 1e-9:                             #@ settled
        change = 0.0
        for i in range(goal):
            for j in range(goal):
                here, lost = chance[i][j], 1 - chance[j][i][0]
                for k in range(goal - i):
                    if k == 1:
                        lost = 1 - chance[j][i][0]
                    best = (lost + sum(here[k + 2:k + sides + 1])) / sides   #@ throw
                    if k > 0:
                        best = max(best, 1 - chance[j][i + k][0])   #@ stop
                    change = max(change, abs(best - here[k]))
                    here[k] = best
    return chance[own][other][0]                     #@ end
`,
        js: `
function chanceToWin(goal, sides, own, other) {
  // chance[i][j][k]: i points against j, and k is the sum of this turn
  const row = (i) => new Float64Array(goal - i + sides).fill(1, goal - i);
  const chance = Array.from({ length: goal }, (_, i) =>
    Array.from({ length: goal }, () => row(i)));     //@ begin
  let change = 1;
  while (change > 1e-9) {                            //@ settled
    change = 0;
    for (let i = 0; i < goal; i++) {
      for (let j = 0; j < goal; j++) {
        const here = chance[i][j];
        for (let k = 0; k < goal - i; k++) {
          let best = 1 - chance[j][i][0];
          for (let r = 2; r <= sides; r++) best += here[k + r];
          best /= sides;                             //@ throw
          if (k > 0) best = Math.max(best, 1 - chance[j][i + k][0]);   //@ stop
          change = Math.max(change, Math.abs(best - here[k]));
          here[k] = best;
        }
      }
    }
  }
  return chance[own][other][0];                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static double chanceToWin(int goal, int sides, int own, int other) {
    // chance[i][j][k]: i points against j, and k is the sum of this turn
    double[][][] chance = new double[goal][goal][];
    for (int i = 0; i < goal; i++) {
      for (int j = 0; j < goal; j++) {
        chance[i][j] = new double[goal - i + sides];
        Arrays.fill(chance[i][j], goal - i, goal - i + sides, 1);   //@ begin
      }
    }
    double change = 1;
    while (change > 1e-9) {                          //@ settled
      change = 0;
      for (int i = 0; i < goal; i++) {
        for (int j = 0; j < goal; j++) {
          double[] here = chance[i][j];
          for (int k = 0; k < goal - i; k++) {
            double best = 1 - chance[j][i][0];
            for (int r = 2; r <= sides; r++) best += here[k + r];
            best /= sides;                           //@ throw
            if (k > 0) best = Math.max(best, 1 - chance[j][i + k][0]);   //@ stop
            change = Math.max(change, Math.abs(best - here[k]));
            here[k] = best;
          }
        }
      }
    }
    return chance[own][other][0];                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

double chanceToWin(int goal, int sides, int own, int other) {
  // chance[i][j][k]: i points against j, and k is the sum of this turn
  vector<vector<vector<double>>> chance(goal, vector<vector<double>>(goal));
  for (int i = 0; i < goal; i++) {
    for (int j = 0; j < goal; j++) {
      chance[i][j].assign(goal - i + sides, 1);      //@ begin
      fill(chance[i][j].begin(), chance[i][j].begin() + goal - i, 0);   //@ begin
    }
  }
  double change = 1;
  while (change > 1e-9) {                            //@ settled
    change = 0;
    for (int i = 0; i < goal; i++) {
      for (int j = 0; j < goal; j++) {
        vector<double>& here = chance[i][j];
        for (int k = 0; k < goal - i; k++) {
          double best = 1 - chance[j][i][0];
          for (int r = 2; r <= sides; r++) best += here[k + r];
          best /= sides;                             //@ throw
          if (k > 0) best = max(best, 1 - chance[j][i + k][0]);   //@ stop
          change = max(change, abs(best - here[k]));
          here[k] = best;
        }
      }
    }
  }
  return chance[own][other][0];                      //@ end
}
`,
      },
    },
    {
      id: 'two-equations-for-each-pair',
      name: 'Solve two equations for each pair of scores',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'n is the goal. For 100 points there are 5,050 pairs with two turns of up to 100 sums each. The choices are right after 6 rounds at most, often after 3, which makes about a million small steps.',
      idea: [
        'Saved points never get fewer, so go through the pairs of scores from the highest total down. Then each “stop” leads to a pair that is done. Open are only two numbers: a, the chance with i against j, and b, the one with j against i.',
        'While the choices stay the same, a depends on b along a straight line. So give each sum of the turn a value and a **slope**, which says how much it changes when b does. After a 1 the slope is −1, at a stop or at the goal it is 0, and a throw takes the average. Go from the largest sum down and keep the running total of the sides 2 to s.',
        'This gives one line for a and one for b: two equations with two unknown numbers. With the solution another choice may be better at some sums. So work out both turns again until a and b stay as they are.',
      ],
      right: 'When a and b no longer change, both equations hold, and each choice in them was the better one for just these numbers. That is what the best play of both means. There is only one such pair of numbers, because an error in one of them comes back smaller. That the rounds end was checked for all dice with 2 to 20 sides and all scores up to a goal of 100: 6 rounds were the most.',
      use: 'When going back and forth is slow, for example if a turn nearly always fails. The idea works for larger circles too, with one equation for each position in them.',
      views: { table: TABLE, turn: TURN },
      *steps({ goal, sides, own, other }) {
        const start = upTo(goal).map(() => Array(goal).fill(undefined))
        yield { at: 'begin', say: 'Go through the pairs from the highest total down. For i against j the chance a is wanted, and b for j against i.', vars: {}, table: table(goal, start), turn: { cells: [] } }
        for (const [i, j] of pairsFrom(goal, own + other)) {
          let a = 0.5, b = 0.5, n = 0, t, u, first
          for (let change = 1; change > 1e-12; n++) {
            t = turnOf(goal, sides, start, i, j, b); u = turnOf(goal, sides, start, j, i, a)
            first ??= [t, u]
            const newA = (t.v + t.s * (u.v - u.s * a - b)) / (1 - t.s * u.s), newB = u.v + u.s * (newA - a)
            change = Math.abs(newA - a) + Math.abs(newB - b); a = newA; b = newB
          }
          start[i][j] = a; start[j][i] = b
          yield { at: ['lines', 'solve', 'keep'], say: `${pairSaid(i, j)}: a = ${three(first[0].v)} − ${three(-first[0].s)} · (b − 0.5). ${n > 2 ? `Then some choices change, and it ends with ${i === j ? `${three(a)} for both` : `a = ${three(a)}, b = ${three(b)}`}` : i === j ? `The same for b, so both are ${three(a)}` : `With the line for b this gives a = ${three(a)}, b = ${three(b)}`}.${t.stops.length ? ` With ${i} points stop at a sum of ${spoken(t.stops.toReversed(), 'or')}.` : ''}`, vars: { i, j }, table: table(goal, start, { now: [[i, j]], ...(i === j ? {} : { pair: [[j, i]] }) }), turn: turnRow(t) }
        }
        yield { at: 'end', say: `The pair ${own} against ${other} is settled. Return ${three(start[own][other])}.`, vars: {}, table: table(goal, start, { good: [[own, other]] }), turn: { cells: [] } }
        return start[own][other]
      },
      code: {
        python: `
def chance_to_win(goal, sides, own, other):
    start = [[0.0] * goal for _ in range(goal)]      #@ begin

    def turn(i, j, back):
        # the chance with i against j, and how it changes with back
        value, slope = [1.0] * (goal - i + sides), [0.0] * (goal - i + sides)
        others, slopes, reply = sides - 1.0 + 1 - back, -1.0, start[j]
        for k in range(goal - i - 1, -1, -1):
            value[k], slope[k] = others / sides, slopes / sides
            if k and 1 - reply[i + k] > value[k]:
                value[k], slope[k] = 1 - reply[i + k], 0.0
            others += value[k + 1] - value[k + sides]
            slopes += slope[k + 1] - slope[k + sides]
        return value[0], slope[0]

    for total in range(2 * goal - 2, own + other - 1, -1):
        for i in range(max(0, total - goal + 1), total // 2 + 1):
            j, a, b, change = total - i, 0.5, 0.5, 1.0
            while change > 1e-12:
                value_a, slope_a = turn(i, j, b)     #@ lines
                value_b, slope_b = turn(j, i, a)     #@ lines
                new_a = value_a + slope_a * (value_b - slope_b * a - b)   #@ solve
                new_a /= 1 - slope_a * slope_b       #@ solve
                new_b = value_b + slope_b * (new_a - a)   #@ solve
                change = abs(new_a - a) + abs(new_b - b)
                a, b = new_a, new_b
            start[i][j], start[j][i] = a, b          #@ keep
    return start[own][other]                         #@ end
`,
        js: `
function chanceToWin(goal, sides, own, other) {
  const start = Array.from({ length: goal }, () => Array(goal).fill(0));   //@ begin
  // The chance with i against j, and how it changes with back
  function turn(i, j, back) {
    const value = new Float64Array(goal - i + sides).fill(1);
    const slope = new Float64Array(goal - i + sides);
    let others = sides - back, slopes = -1;
    for (let k = goal - i - 1; k >= 0; k--) {
      value[k] = others / sides;
      slope[k] = slopes / sides;
      if (k > 0 && 1 - start[j][i + k] > value[k]) {
        value[k] = 1 - start[j][i + k];
        slope[k] = 0;
      }
      others += value[k + 1] - value[k + sides];
      slopes += slope[k + 1] - slope[k + sides];
    }
    return [value[0], slope[0]];
  }
  for (let total = 2 * goal - 2; total >= own + other; total--) {
    for (let i = Math.max(0, total - goal + 1); 2 * i <= total; i++) {
      const j = total - i;
      let a = 0.5, b = 0.5, change = 1;
      while (change > 1e-12) {
        const [valueA, slopeA] = turn(i, j, b);      //@ lines
        const [valueB, slopeB] = turn(j, i, a);      //@ lines
        const newA = (valueA + slopeA * (valueB - slopeB * a - b)) / (1 - slopeA * slopeB);   //@ solve
        const newB = valueB + slopeB * (newA - a);   //@ solve
        change = Math.abs(newA - a) + Math.abs(newB - b);
        a = newA;
        b = newB;
      }
      start[i][j] = a;                               //@ keep
      start[j][i] = b;                               //@ keep
    }
  }
  return start[own][other];                          //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  // The chance with i against j, and how it changes with back
  static double[] turn(double[][] start, int sides, int i, int j, double back) {
    int goal = start.length;
    double[] value = new double[goal - i + sides], slope = new double[goal - i + sides];
    Arrays.fill(value, 1);
    double others = sides - back, slopes = -1;
    for (int k = goal - i - 1; k >= 0; k--) {
      value[k] = others / sides;
      slope[k] = slopes / sides;
      if (k > 0 && 1 - start[j][i + k] > value[k]) {
        value[k] = 1 - start[j][i + k];
        slope[k] = 0;
      }
      others += value[k + 1] - value[k + sides];
      slopes += slope[k + 1] - slope[k + sides];
    }
    return new double[] {value[0], slope[0]};
  }

  static double chanceToWin(int goal, int sides, int own, int other) {
    double[][] start = new double[goal][goal];       //@ begin
    for (int total = 2 * goal - 2; total >= own + other; total--) {
      for (int i = Math.max(0, total - goal + 1); 2 * i <= total; i++) {
        int j = total - i;
        double a = 0.5, b = 0.5, change = 1;
        while (change > 1e-12) {
          double[] f = turn(start, sides, i, j, b);  //@ lines
          double[] g = turn(start, sides, j, i, a);  //@ lines
          double newA = (f[0] + f[1] * (g[0] - g[1] * a - b)) / (1 - f[1] * g[1]);   //@ solve
          double newB = g[0] + g[1] * (newA - a);    //@ solve
          change = Math.abs(newA - a) + Math.abs(newB - b);
          a = newA;
          b = newB;
        }
        start[i][j] = a;                             //@ keep
        start[j][i] = b;                             //@ keep
      }
    }
    return start[own][other];                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

struct Line { double value, slope; };

// The chance with i against j, and how it changes with back
Line turn(const vector<vector<double>>& start, int sides, int i, int j, double back) {
  const int goal = start.size();
  vector<Line> at(goal - i + sides, Line{1, 0});
  double others = sides - back, slopes = -1;
  for (int k = goal - i - 1; k >= 0; k--) {
    at[k] = {others / sides, slopes / sides};
    if (k > 0 && 1 - start[j][i + k] > at[k].value) at[k] = {1 - start[j][i + k], 0};
    others += at[k + 1].value - at[k + sides].value;
    slopes += at[k + 1].slope - at[k + sides].slope;
  }
  return at[0];
}

double chanceToWin(int goal, int sides, int own, int other) {
  vector<vector<double>> start(goal, vector<double>(goal, 0));   //@ begin
  for (int total = 2 * goal - 2; total >= own + other; total--) {
    for (int i = max(0, total - goal + 1); 2 * i <= total; i++) {
      const int j = total - i;
      double a = 0.5, b = 0.5, change = 1;
      while (change > 1e-12) {
        const Line f = turn(start, sides, i, j, b);  //@ lines
        const Line g = turn(start, sides, j, i, a);  //@ lines
        const double newA =                          //@ solve
            (f.value + f.slope * (g.value - g.slope * a - b)) / (1 - f.slope * g.slope);   //@ solve
        const double newB = g.value + g.slope * (newA - a);   //@ solve
        change = abs(newA - a) + abs(newB - b);
        a = newA;
        b = newB;
      }
      start[i][j] = a;                               //@ keep
      start[j][i] = b;                               //@ keep
    }
  }
  return start[own][other];                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Stops when a throw brings nothing on average', '1 - back', '-1', '1 - start[j][i + k]', '2 * k >= sides * (sides + 1) - 2'],
    ['Never stops', '1 - back', '-1', '1 - start[j][i + k]', 'false'],
    ['Does not exchange the scores', '1 - back', '-1', '1 - start[i + k][j]', 'stop > value[k]'],
    ['Keeps the sum after a 1', '(k > 0 ? 1 - start[j][i + k] : 1 - back)', '(k > 0 ? 0 : -1)', '1 - start[j][i + k]', 'stop > value[k]'],
    ['Solves the equations only once', '1 - back', '-1', '1 - start[j][i + k]', 'stop > value[k]', 1],
  ].map(([name, lost, lean, after, stops, rounds = 40]) => ({
    name,
    js: `
function chanceToWin(goal, sides, own, other) {
  const start = Array.from({ length: goal }, () => Array(goal).fill(0));
  function turn(i, j, back) {
    const value = new Float64Array(goal - i + sides).fill(1), slope = new Float64Array(goal - i + sides);
    let others = sides - 1, slopes = 0;
    for (let k = goal - i - 1; k >= 0; k--) {
      value[k] = (${lost} + others) / sides;
      slope[k] = (${lean} + slopes) / sides;
      const stop = k > 0 ? ${after} : 0;
      if (k > 0 && ${stops}) { value[k] = stop; slope[k] = 0; }
      others += value[k + 1] - value[k + sides];
      slopes += slope[k + 1] - slope[k + sides];
    }
    return [value[0], slope[0]];
  }
  for (let total = 2 * goal - 2; total >= own + other; total--) {
    for (let i = Math.max(0, total - goal + 1); 2 * i <= total; i++) {
      const j = total - i;
      let a = 0.5, b = 0.5, change = 1;
      for (let n = 0; n < ${rounds} && change > 1e-12; n++) {
        const [valueA, slopeA] = turn(i, j, b), [valueB, slopeB] = turn(j, i, a);
        const newA = (valueA + slopeA * (valueB - slopeB * a - b)) / (1 - slopeA * slopeB);
        const newB = valueB + slopeB * (newA - a);
        change = Math.abs(newA - a) + Math.abs(newB - b);
        a = newA;
        b = newB;
      }
      start[i][j] = a;
      start[j][i] = b;
    }
  }
  return start[own][other];
}
`,
  })),
  mistakes: [
    { title: 'Stopping at a fixed sum', text: 'With six sides the next throw wins as much as it loses on average when 20 points lie on the table. That rule is good for collecting points, but here only the race counts. Close to the goal, or if the other one is close, you have to throw on.', wrong: 'Stops when a throw brings nothing on average', shows: { goal: 6, sides: 2, own: 0, other: 5 } },
    { title: 'Forgetting to exchange the scores', text: 'The table always speaks of the one who is to throw. After your turn that is the other one, so their points come first and yours second, and your chance is 1 minus theirs.', wrong: 'Does not exchange the scores', shows: { goal: 6, sides: 2, own: 0, other: 0 } },
    { title: 'Cutting the circle with a guess', text: 'After two turns without points everything is as before, so the chance depends on itself. A guess such as one half for this case is wrong nearly everywhere. Repeat until nothing changes, or solve the equations.', },
    { title: 'Solving only once', text: 'The lines belong to certain choices. With the numbers that come out, stopping may be better at a sum where you threw on before, and then the lines change. Solve again until nothing changes any more.', wrong: 'Solves the equations only once', shows: { goal: 6, sides: 2, own: 1, other: 3 } },
    { title: 'Saving the sum after a 1', text: 'A 1 takes away all that was collected in this turn. So its branch leads to the other one with your old points, whatever the sum was.', wrong: 'Keeps the sum after a 1', shows: { goal: 6, sides: 2, own: 0, other: 3 } },
  ],
  questions: [
    { q: 'Why does the order of the pairs matter?', a: 'If you stop, your points grow, so the total of both scores grows too. Going from the highest total down, each “stop” looks at a pair that is done. Only the throw of a 1 leads to the same total, and that is the small circle between two positions.' },
    { q: 'Is there a rule of thumb for six sides and 100 points?', a: 'Stopping at 20 or more comes close. At the start of a game the best play wins with 0.5306 when it begins. It departs from the rule when one of the two is near the goal: behind you throw on longer, ahead you stop a little sooner.' },
    { q: 'Does the goal itself matter, or only what is missing?', a: 'Only the missing points. With 70 against 60 points and the goal 100 the chance is the same as with 20 against 10 and the goal 50, because 30 and 40 are missing both times. So one table for the largest goal answers all smaller ones as well.' },
    { q: 'Do I have to solve equations?', a: 'No. For a pair of scores you can also begin with any a and b, work out a from b, then b from a, and go on until nothing changes. With six sides and a goal of 100 that takes some 30 repeats for each pair, in Python about six times as long as the equations.' },
  ],
  related: ['value-of-a-game-tree', 'game-that-may-go-on-forever', 'which-die-wins-more-often', 'chance-to-stop-within-a-range'],
}
