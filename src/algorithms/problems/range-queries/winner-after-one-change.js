const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const powerBelow = (n) => 2 ** Math.floor(Math.log2(n))
const list = (xs) => (xs.length < 2 ? `${xs[0] ?? ''}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// Who wins a game: the stronger one, and in a tie the one with the smaller number, who stands on the left
const winner = (strength, a, b) => (strength[b] > strength[a] ? b : a)
// The whole plan of the cup: place 1 is the final, places n to 2n − 1 are the robots themselves
function cup(strength) {
  const n = strength.length, win = Array(2 * n).fill(null)
  for (let i = 0; i < n; i++) win[n + i] = i
  for (let i = n - 1; i > 0; i--) win[i] = winner(strength, win[2 * i], win[2 * i + 1])
  return win
}
const wayUp = (i) => { const out = []; for (; i >= 1; i = Math.floor(i / 2)) out.push(i); return out }
// From the final down to the robot who won it: all places that show the champion
const wayOf = (win) => { const out = []; for (let i = 1; i < win.length; i = 2 * i + (win[2 * i] === win[1] ? 0 : 1)) out.push(i); return out }
function plan(strength, win, tone = {}) {
  const n = strength.length, at = (places) => places.map((p) => p - 1)
  return { cells: win.slice(1).map((r) => (r === null ? '' : r)), kids: range(1, 2 * n).map((i) => (i < n ? [2 * i - 1, 2 * i] : [])), root: 0, tone: Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, at(l)])), notes: win.slice(1).map((r) => (r === null ? '' : `${strength[r]}`)) }
}
const PLAN = { type: 'tree', label: 'who wins each game, below it the strength' }

export default {
  rank: 411,
  title: 'Winner after one change',
  known: ['tournament tree', 'segment tree with point updates'],
  also: ['knockout tournament', 'maximum with point updates', 'winner tree'],
  level: 'easy',
  tags: ['segment tree', 'simulation', 'divide and conquer'],
  topics: ['segment-trees'],
  about: 'Numbers play a knock-out cup and the larger one goes on. After one number has changed, find the new winner without playing everything again.',

  task: [
    'Robots play a cup. In the first round robot 0 meets 1, robot 2 meets 3 and so on. The winners go on and meet again in pairs, neighbour against neighbour, until one is left. `strength[i]` is the strength of robot `i`. The stronger one wins, and in a tie the one with the smaller number. The number of robots is a power of two.',
    'Every evening one robot is rebuilt: `changes[j]` = `[robot, value]` gives it a new strength, which it keeps from then on. After each change the whole cup is played. Return the number of the winning robot for every evening.',
  ],
  call: {
    name: 'cupWinners',
    takes: {
      strength: { type: 'int[]', label: 'Strength of each robot', min: 0, max: 999, least: 1, upTo: 65536, most: 8 },
      changes: { type: 'int[][]', label: 'Changes: robot, new strength', min: 0, max: 65535, least: 1, upTo: 50000, most: 5 },
    },
    gives: 'int[]',
    valid({ strength, changes }) {
      const n = strength.length
      if (powerBelow(n) !== n) return 'The number of robots has to be a power of two: 1, 2, 4, 8 and so on.'
      if (changes.some((c) => c.length !== 2)) return 'Each change has two numbers: a robot and its new strength.'
      if (changes.some((c) => c[0] >= n)) return `A change names a robot that is not there. The last one is ${n - 1}.`
      if (changes.some((c) => c[1] > 999)) return 'A strength goes from 0 to 999.'
      return undefined
    },
  },
  examples: [
    { in: { strength: [5, 8, 3, 8, 6, 2, 7, 4], changes: [[4, 9], [4, 6], [1, 1], [6, 8]] }, out: [4, 1, 3, 3], why: 'With 9 robot 4 beats all. Back at 6 it does not, and of the two with 8 robot 1 goes on. Then 1 gets weak and 3 wins. At the end 3 and 6 both have 8.' },
    { in: { strength: [2, 7, 7, 1], changes: [[0, 7], [0, 3], [3, 50]] }, out: [0, 1, 3], why: 'Three robots with 7: the smallest number wins, first robot 0, then robot 1.' },
    { in: { strength: [12, 20], changes: [[1, 12], [0, 11]] }, out: [0, 1], why: 'In the tie robot 0 goes on. Then it loses one point, and the changes before still count.' },
  ],
  limits: [
    { is: '1 to 65,536 robots, always a power of two', so: 'One cup has up to 65,535 games in 16 rounds.', met: ({ strength }) => strength.length === 65536 },
    { is: '1 to 50,000 changes', so: 'Playing all games every evening would be more than three billion of them.' },
  ],
  hints: [
    'Robot 5 was rebuilt. Can the game between robots 0 and 1 end in another way than yesterday?',
    'Draw the plan of the cup for eight robots. In which games can robot 5 or its successor appear at all?',
    'Write down the winner of every game. Then one evening costs one game per round. How do you get from a game to the one that comes after it?',
  ],
  asks: {
    views: { plan: PLAN },
    *steps({ strength: given }) {
      const strength = [...given], draw = (say, tone, win = cup(strength)) => ({ say, plan: plan(strength, win, tone) })
      yield draw('Eight robots stand in the lowest line, with their strengths below. Neighbours play first.', { now: range(8, 16) }, cup(strength).map((r, i) => (i >= 8 ? r : null)))
      yield draw('The stronger one goes on, line by line. Robots 1 and 3 both have 8, and the smaller number wins. So the cup goes to 1.', { good: wayOf(cup(strength)), bad: [5, 11] })
      strength[4] = 9
      yield draw('First evening: robot 4 gets the strength 9. It wins its three games and the cup.', { good: wayOf(cup(strength)) })
      strength[4] = 6
      yield draw('Second evening: it is set back to 6. Now robot 1 wins again.', { good: wayOf(cup(strength)), bad: [12] })
      strength[1] = 1
      yield draw('Third evening: robot 1 falls to 1, and this stays so. Robot 3 wins.', { good: wayOf(cup(strength)), bad: [9] })
      strength[6] = 8
      yield draw('Fourth evening: robot 6 reaches 8, but loses the tie against 3. Return the four winners: 4, 1, 3, 3.', { good: wayOf(cup(strength)), bad: [14, 7, 3] })
    },
  },
  cases: [
    { name: 'A single robot', in: { strength: [5], changes: [[0, 0], [0, 7]] } },
    { name: 'The champion gets weaker', in: { strength: [1, 9, 4, 6], changes: [[1, 5], [1, 0]] } },
    { name: 'The champion gets weaker but still wins', in: { strength: [1, 90, 4, 6], changes: [[1, 50], [1, 7]] } },
    { name: 'A change that changes nothing', in: { strength: [3, 3, 3, 3], changes: [[2, 3], [3, 1]] } },
    { name: 'All equal, then each one weaker', in: { strength: [6, 6, 6, 6], changes: [[0, 5], [1, 5], [2, 5], [3, 5]] } },
    { name: 'The same robot every evening', in: { strength: [4, 8, 2, 7, 5, 1, 3, 6], changes: [[5, 9], [5, 8], [5, 7], [5, 100]] } },
    { name: 'Sixteen robots', in: { strength: range(0, 16).map((i) => (i * 7) % 16), changes: [[7, 0], [14, 0], [5, 0], [12, 99], [0, 99]] } },
    { name: 'A single change', in: { strength: [3, 8], changes: [[0, 9]] } },
  ],
  large: [1024, 65536],
  random(r, size) {
    const small = size === undefined, n = small ? r.pick([1, 2, 4, 8, 8]) : powerBelow(size), top = small ? 9 : 999
    return { strength: r.ints(n, 0, top), changes: r.list(small ? r.int(1, 5) : Math.min(size, 50000), () => [r.int(0, n - 1), r.int(0, top)]) }
  },
  worst(size) {
    const n = powerBelow(size)
    return { strength: range(0, n).map((i) => (i * 37) % 900), changes: range(0, Math.min(size, 50000)).map((j) => [(j * 61) % n, j % 2 ? 999 - (j % 50) : j % 7]) }
  },

  approaches: [
    {
      id: 'play-the-whole-cup-again',
      name: 'Play the whole cup again',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'A cup of n robots has n − 1 games, since each game sends one robot home. With q changes they are all played q times.',
      idea: [
        'Write down the new strength. Then play round after round: of two neighbours the winner goes into the list for the next round.',
        'When only one robot is left in the list, it is the winner of the evening.',
      ],
      right: 'It is played exactly as the rules say, with the strengths of this evening. The neighbour on the left always has the smaller number, so it goes on in a tie.',
      use: 'For a single evening, or for a small cup.',
      views: { plan: PLAN },
      *steps({ strength: given, changes }) {
        const strength = [...given], n = strength.length, out = []
        for (const [robot, value] of changes) {
          const old = strength[robot], win = Array(2 * n).fill(null)
          strength[robot] = value
          for (let i = 0; i < n; i++) win[n + i] = i
          yield { at: 'change', say: `Robot ${robot} changes from ${old} to ${value}. ${n > 1 ? 'Then all games are played anew.' : ''}`.trim(), vars: { robot, value }, plan: plan(strength, win, { now: [n + robot] }) }
          for (let first = n / 2, round = 1; first >= 1; first /= 2, round++) {
            const games = range(first, 2 * first)
            for (const i of games) win[i] = winner(strength, win[2 * i], win[2 * i + 1])
            yield { at: 'round', say: first === 1 ? `The final: ${win[2]} with ${strength[win[2]]} against ${win[3]} with ${strength[win[3]]}. The winner is ${win[1]}.` : `Round ${round} has ${games.length} games. Robots ${list(games.map((i) => win[i]))} go on.`, vars: { robot, round }, plan: plan(strength, win, { now: games, pair: range(2 * first, 4 * first) }) }
          }
          out.push(win[1])
          yield { at: 'winner', say: `${n === 1 ? 'There is nobody to play against, so' : `After ${n - 1} ${n === 2 ? 'game' : 'games'}`} robot ${win[1]} has the cup of this evening.`, vars: { robot, winner: win[1] }, plan: plan(strength, win, { good: wayOf(win) }) }
        }
        return out
      },
      code: {
        python: `
def cup_winners(strength, changes):
    strength, winners = strength[:], []
    for robot, value in changes:
        strength[robot] = value               #@ change
        still_in = list(range(len(strength)))
        while len(still_in) > 1:
            still_in = [b if strength[b] > strength[a] else a #@ round
                        for a, b in zip(still_in[::2], still_in[1::2])]   #@ round
        winners.append(still_in[0])           #@ winner
    return winners
`,
        js: `
function cupWinners(strength, changes) {
  const power = [...strength], winners = [], stillIn = Array(power.length);
  for (const [robot, value] of changes) {
    power[robot] = value;                     //@ change
    for (let i = 0; i < power.length; i++) stillIn[i] = i;
    for (let count = power.length; count > 1; count /= 2) {
      for (let i = 0; i < count; i += 2) {
        const a = stillIn[i], b = stillIn[i + 1];
        stillIn[i / 2] = power[b] > power[a] ? b : a;   //@ round
      }
    }
    winners.push(stillIn[0]);                 //@ winner
  }
  return winners;
}
`,
        java: `
class Solution {
  static int[] cupWinners(int[] strength, int[][] changes) {
    int n = strength.length;
    int[] power = strength.clone(), winners = new int[changes.length], stillIn = new int[n];
    for (int j = 0; j < changes.length; j++) {
      power[changes[j][0]] = changes[j][1];   //@ change
      for (int i = 0; i < n; i++) stillIn[i] = i;
      for (int count = n; count > 1; count /= 2) {
        for (int i = 0; i < count; i += 2) {
          int a = stillIn[i], b = stillIn[i + 1];
          stillIn[i / 2] = power[b] > power[a] ? b : a;   //@ round
        }
      }
      winners[j] = stillIn[0];                //@ winner
    }
    return winners;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> cupWinners(const vector<int>& strength, const vector<vector<int>>& changes) {
  int n = strength.size();
  vector<int> power = strength, winners, stillIn(n);
  for (const vector<int>& change : changes) {
    power[change[0]] = change[1];             //@ change
    for (int i = 0; i < n; i++) stillIn[i] = i;
    for (int count = n; count > 1; count /= 2) {
      for (int i = 0; i < count; i += 2) {
        int a = stillIn[i], b = stillIn[i + 1];
        stillIn[i / 2] = power[b] > power[a] ? b : a;   //@ round
      }
    }
    winners.push_back(stillIn[0]);            //@ winner
  }
  return winners;
}
`,
      },
    },
    {
      id: 'only-one-group-plays-again',
      name: 'Only one group plays again',
      time: 'O(n + q · √n)', space: 'O(n)',
      cost: 'With groups of about √n robots there are also about √n groups. A change costs one look at each robot of one group and one at each group. The copy of the strengths takes n places, the best of the groups only about √n.',
      idea: [
        'Whoever wins the cup is the strongest of all, and with several equally strong ones the first. So the games need not be played in the given order.',
        'Divide the robots into groups of neighbours and note the best of each group. A change concerns one group only, so look for the best there again.',
        'Then compare the best of all groups with each other. The first of the strongest wins.',
      ],
      right: 'A robot that beats all others wins each of its games, in whatever order they are played. In all groups but one nobody has changed, so the best noted there is still the best. The strongest of all is the best of its group and therefore among those compared at the end.',
      use: 'When a quick solution is wanted that can be written without much thinking. The same trick with groups helps with many questions about ranges.',
      views: { robots: { type: 'row', label: 'strength of each robot' }, best: { type: 'grid', label: 'the best of each group' } },
      *steps({ strength: given, changes }) {
        const strength = [...given], n = strength.length, out = []
        let size = 1
        while (size * size < n) size *= 2
        const groups = range(0, n / size), members = (g) => range(g * size, (g + 1) * size), bestOf = (robots) => robots.reduce((a, b) => (strength[b] > strength[a] ? b : a)), best = groups.map((g) => bestOf(members(g)))
        const name = (g) => (size === 1 ? `robot ${g}` : `robots ${g * size} to ${(g + 1) * size - 1}`)
        const draw = (at, say, tone, marks = {}, vars = {}) => ({ at, say, vars, robots: { cells: strength, tone }, best: { rows: [best, best.map((r) => strength[r])], left: ['robot', 'has'], top: groups.map((g) => `${g}`), tone: marks } })
        yield draw('begin', `The strongest wins, in whatever order the games are played. So make groups of ${size} and note the best of each: ${list(best)}.`, { good: [...best] }, { good: groups.map((g) => [0, g]) })
        for (const [robot, value] of changes) {
          const g = Math.floor(robot / size), old = strength[robot], before = best[g]
          strength[robot] = value
          best[g] = bestOf(members(g))
          yield draw(['change', 'group'], `Robot ${robot} changes from ${old} to ${value}. It belongs to group ${g}, ${name(g)}. The best there is ${best[g] === before ? 'still' : 'now'} ${best[g]}. ${groups.length > 1 ? 'The other groups are as before.' : ''}`.trim(), { pair: members(g), now: [robot], gone: range(0, n).filter((i) => Math.floor(i / size) !== g) }, { now: [[0, g], [1, g]] }, { robot, value, group: g })
          const w = bestOf(best)
          out.push(w)
          yield draw('winner', groups.length > 1 ? `Compare the best of the groups: ${list(best.map((r) => `${r} with ${strength[r]}`))}. The winner is ${w}.` : `There is only this group, so ${w} is the winner.`, { good: [w], pair: best.filter((r) => r !== w) }, { good: [[0, best.indexOf(w)], [1, best.indexOf(w)]] }, { winner: w })
        }
        return out
      },
      code: {
        python: `
def cup_winners(strength, changes):
    power, size = strength[:], 1
    while size * size < len(power):
        size *= 2

    def best_of(robots):
        best = robots[0]
        for r in robots:
            if power[r] > power[best]:
                best = r
        return best

    def members(group):
        return range(group * size, (group + 1) * size)

    best = [best_of(members(g)) for g in range(len(power) // size)]   #@ begin
    winners = []
    for robot, value in changes:
        power[robot] = value                  #@ change
        group = robot // size
        best[group] = best_of(members(group)) #@ group
        winners.append(best_of(best))         #@ winner
    return winners
`,
        js: `
function cupWinners(strength, changes) {
  const power = [...strength];
  let size = 1;
  while (size * size < power.length) size *= 2;

  function bestIn(group) {
    let best = group * size;
    for (let r = best + 1; r < (group + 1) * size; r++) {
      if (power[r] > power[best]) best = r;
    }
    return best;
  }

  const best = [];
  for (let g = 0; g < power.length / size; g++) best.push(bestIn(g));   //@ begin
  return changes.map(([robot, value]) => {
    power[robot] = value;                     //@ change
    const group = Math.floor(robot / size);
    best[group] = bestIn(group);              //@ group
    let winner = best[0];
    for (const r of best) if (power[r] > power[winner]) winner = r;   //@ winner
    return winner;
  });
}
`,
        java: `
class Solution {
  static int[] cupWinners(int[] strength, int[][] changes) {
    int[] power = strength.clone(), winners = new int[changes.length];
    int size = 1;
    while (size * size < power.length) size *= 2;
    int[] best = new int[power.length / size];
    for (int g = 0; g < best.length; g++) best[g] = bestIn(g, size, power);   //@ begin

    for (int j = 0; j < changes.length; j++) {
      int robot = changes[j][0], group = robot / size;
      power[robot] = changes[j][1];           //@ change
      best[group] = bestIn(group, size, power);   //@ group
      int winner = best[0];
      for (int r : best) if (power[r] > power[winner]) winner = r;   //@ winner
      winners[j] = winner;
    }
    return winners;
  }

  static int bestIn(int group, int size, int[] power) {
    int best = group * size;
    for (int r = best + 1; r < (group + 1) * size; r++) {
      if (power[r] > power[best]) best = r;
    }
    return best;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int bestIn(int group, int size, const vector<int>& power) {
  int best = group * size;
  for (int r = best + 1; r < (group + 1) * size; r++) {
    if (power[r] > power[best]) best = r;
  }
  return best;
}

vector<int> cupWinners(const vector<int>& strength, const vector<vector<int>>& changes) {
  vector<int> power = strength, best, winners;
  int n = power.size(), size = 1;
  while (size * size < n) size *= 2;
  for (int g = 0; g < n / size; g++) best.push_back(bestIn(g, size, power));   //@ begin

  for (const vector<int>& change : changes) {
    int group = change[0] / size;
    power[change[0]] = change[1];             //@ change
    best[group] = bestIn(group, size, power); //@ group
    int winner = best[0];
    for (int r : best) if (power[r] > power[winner]) winner = r;   //@ winner
    winners.push_back(winner);
  }
  return winners;
}
`,
      },
    },
    {
      id: 'only-the-games-on-one-way-up',
      name: 'Play only the games on one way up',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'The first cup has n − 1 games. After that each change costs one game per round, 16 with 65,536 robots.',
      idea: [
        'Play the whole cup once and write down the winner of every game. The final is game 1, the two before it are 2 and 3, and so on. The games before game `i` are 2 · `i` and 2 · `i` + 1.',
        'If a robot changes, begin at its place in the lowest line. Play its first game again, then the game after it, up to the final. From one game to the next you halve the number.',
        'All other games are not touched: neither of their two sides has changed. For the opponent on the way take the winner that is written down.',
      ],
      right: 'One node of this tree stands for a part of the cup, and in it is written who wins this part. A changed robot belongs only to the parts on its way up, so all others keep their winner. On the way each game is played after the one below it, so both sides are right when it is their turn. The last one is the final.',
      use: 'This is a segment tree in its simplest form. Instead of “the stronger one” you can write down sums or smallest values, and the way up stays the same.',
      views: { plan: PLAN },
      *steps({ strength: given, changes }) {
        const strength = [...given], n = strength.length, win = Array(2 * n).fill(null), out = []
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars, plan: plan(strength, win, tone) })
        for (let i = 0; i < n; i++) win[n + i] = i
        for (let i = n - 1; i > 0; i--) win[i] = winner(strength, win[2 * i], win[2 * i + 1])
        yield draw(n > 1 ? ['begin', 'first'] : 'begin', n > 1 ? `Play the cup once and write down who wins each game. One circle stands for a part of the cup and shows who is the best of all robots below it.` : 'There is only one robot, so there are no games.', { good: wayOf(win) })
        for (const [robot, value] of changes) {
          const old = strength[robot], way = wayUp(n + robot), done = [], last = [...win]
          strength[robot] = value
          for (const i of way.slice(1)) win[i] = null
          yield draw('change', `Robot ${robot} changes from ${old} to ${value}. ${n > 1 ? `Only the ${way.length === 2 ? 'game' : `${way.length - 1} games`} on its way up can end in another way, so wipe ${way.length === 2 ? 'it' : 'them'} out. In all others nobody has changed.` : ''}`.trim(), { now: [n + robot], pair: way.slice(1), gone: range(1, 2 * n).filter((i) => !way.includes(i)) }, { robot, value })
          for (const i of way.slice(1)) {
            const a = win[2 * i], b = win[2 * i + 1], before = last[i]
            done.push(way[done.length])
            win[i] = winner(strength, a, b)
            const tie = strength[a] === strength[b]
            yield draw(['up', 'game'], `Game ${i}: ${a} with ${strength[a]} against ${b} with ${strength[b]}. ${tie ? `A tie, so the smaller number goes on, ${win[i]}.` : `${win[i]} wins${win[i] === before ? ', as before' : ''}.`}${i === 1 ? ' That was the final.' : ''}`, { now: [i], pair: [2 * i, 2 * i + 1], kept: done.filter((p) => Math.floor(p / 2) !== i) }, { i, robot })
          }
          out.push(win[1])
          yield draw('winner', `Robot ${win[1]} has the cup of this evening${n > 1 ? `, and it took ${way.length === 2 ? 'one game' : `${way.length - 1} games instead of ${n - 1}`}` : ''}.`, { good: wayOf(win) }, { winner: win[1] })
        }
        return out
      },
      code: {
        python: `
def cup_winners(strength, changes):
    power, n = strength[:], len(strength)
    win = [0] * n + list(range(n))            #@ begin

    def game(i):
        a, b = win[2 * i], win[2 * i + 1]
        win[i] = b if power[b] > power[a] else a   #@ game

    for i in range(n - 1, 0, -1):
        game(i)                               #@ first

    winners = []
    for robot, value in changes:
        power[robot] = value                  #@ change
        i = (n + robot) // 2
        while i >= 1:
            game(i)
            i //= 2                           #@ up
        winners.append(win[1])                #@ winner
    return winners
`,
        js: `
function cupWinners(strength, changes) {
  const power = [...strength], n = power.length, win = Array(2 * n).fill(0);
  for (let i = 0; i < n; i++) win[n + i] = i; //@ begin

  function game(i) {
    const a = win[2 * i], b = win[2 * i + 1];
    win[i] = power[b] > power[a] ? b : a;     //@ game
  }
  for (let i = n - 1; i > 0; i--) game(i);    //@ first

  return changes.map(([robot, value]) => {
    power[robot] = value;                     //@ change
    for (let i = (n + robot) >> 1; i >= 1; i >>= 1) game(i);   //@ up
    return win[1];                            //@ winner
  });
}
`,
        java: `
class Solution {
  static int[] cupWinners(int[] strength, int[][] changes) {
    int n = strength.length;
    int[] power = strength.clone(), win = new int[2 * n], winners = new int[changes.length];
    for (int i = 0; i < n; i++) win[n + i] = i;   //@ begin
    for (int i = n - 1; i > 0; i--) game(i, win, power);   //@ first

    for (int j = 0; j < changes.length; j++) {
      power[changes[j][0]] = changes[j][1];   //@ change
      for (int i = (n + changes[j][0]) / 2; i >= 1; i /= 2) game(i, win, power);   //@ up
      winners[j] = win[1];                    //@ winner
    }
    return winners;
  }

  static void game(int i, int[] win, int[] power) {
    int a = win[2 * i], b = win[2 * i + 1];
    win[i] = power[b] > power[a] ? b : a;     //@ game
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void game(int i, vector<int>& win, const vector<int>& power) {
  int a = win[2 * i], b = win[2 * i + 1];
  win[i] = power[b] > power[a] ? b : a;       //@ game
}

vector<int> cupWinners(const vector<int>& strength, const vector<vector<int>>& changes) {
  int n = strength.size();
  vector<int> power = strength, win(2 * n), winners;
  for (int i = 0; i < n; i++) win[n + i] = i; //@ begin
  for (int i = n - 1; i > 0; i--) game(i, win, power);   //@ first

  for (const vector<int>& change : changes) {
    power[change[0]] = change[1];             //@ change
    for (int i = (n + change[0]) / 2; i >= 1; i /= 2) game(i, win, power);   //@ up
    winners.push_back(win[1]);                //@ winner
  }
  return winners;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only with the last champion',
      js: `
function cupWinners(strength, changes) {
  const power = [...strength];
  let champion = 0;
  power.forEach((p, i) => { if (p > power[champion]) champion = i; });
  return changes.map(([robot, value]) => {
    power[robot] = value;
    if (value > power[champion] || (value === power[champion] && robot < champion)) champion = robot;
    return champion;
  });
}
`,
    },
    {
      name: 'Lets the larger number win a tie',
      js: `
function cupWinners(strength, changes) {
  const power = [...strength];
  return changes.map(([robot, value]) => {
    power[robot] = value;
    let best = 0;
    power.forEach((p, i) => { if (p >= power[best]) best = i; });
    return best;
  });
}
`,
    },
    {
      name: 'Forgets a change after the evening',
      js: `
function cupWinners(strength, changes) {
  return changes.map(([robot, value]) => {
    const power = [...strength];
    power[robot] = value;
    let best = 0;
    power.forEach((p, i) => { if (p > power[best]) best = i; });
    return best;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking only whether the champion is beaten', text: 'That is right as long as robots get stronger. If the champion itself is made weaker, another robot may win, and nobody has kept in mind which one that is. The plan of the cup shows it: only those who lost a game against the champion come into question.', wrong: 'Compares only with the last champion', shows: { strength: [9, 5], changes: [[0, 1]] } },
    { title: 'A tie the wrong way round', text: 'In a tie the smaller number goes on, that is always the side on the left. So the right one must be strictly stronger to win: `>` and not `>=`.', wrong: 'Lets the larger number win a tie', shows: { strength: [4, 1], changes: [[1, 4]] } },
    { title: 'Beginning each evening from the start', text: 'A new strength stays until the robot is rebuilt again. Write it into the list itself, not into a copy for one evening.', wrong: 'Forgets a change after the evening', shows: { strength: [5, 3], changes: [[1, 8], [0, 6]] } },
    { title: 'Stopping when the winner is the same', text: 'If the same robot wins a game as before, its strength may still be another one. Then a later game can end in another way. You may stop early only if the changed robot is not the winner and was not before either.' },
  ],
  questions: [
    { q: 'What does one node of the tree stand for?', a: 'For one part of the cup: a single robot, a pair, a group of four and so on. In it stands who is the best of this part. That is all the next round has to know.' },
    { q: 'Why is halving the number the way to the next game?', a: 'Games 2 · i and 2 · i + 1 send their winners into game i. So from either of them you get to i by halving and leaving out the rest. From robot 5 of eight, at place 13, it goes to 6, 3 and 1.' },
    { q: 'Why does the tree hold numbers and not strengths?', a: 'The answer is the number of the robot. With the number you can always look up its strength, but not the other way round, since several robots may be equally strong.' },
    { q: 'Would a heap do as well?', a: 'A heap gives the strongest at once, but a robot somewhere inside of it has to be found and moved when it changes. That needs an extra list of positions. In the cup every robot has a fixed place.' },
    { q: 'What if the number of robots is no power of two?', a: 'Fill the places up with robots of strength −1. They never win against a real one. This at most doubles the size of the tree.' },
  ],
  related: ['build-a-segment-tree', 'smallest-value-in-a-range-with-changes', 'parts-of-a-segment-tree-for-a-range'],
}
