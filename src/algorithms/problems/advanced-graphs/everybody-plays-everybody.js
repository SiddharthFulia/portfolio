const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const PLAN = { type: 'grid', look: 'table', label: 'plan: a row for each evening' }
const TABLE = { type: 'grid', look: 'map', label: 'the long table' }
/** The plan so far. `rows` may be short, what is missing stays empty. undefined is an empty field, -1 a free evening. */
const sheet = (players, rows, tone = {}) => ({
  rows: upTo(players - 1 + (players % 2)).map((e) => upTo(players).map((p) => { const x = rows[e]?.[p]; return x === undefined ? '' : x < 0 || x >= players ? '–' : `${x}` })),
  top: upTo(players).map(String), left: upTo(players - 1 + (players % 2)).map((e) => `${e + 1}`), tone,
})
/** Each pair gets a colour of its own, at the table and in the plan. */
const colours = (pairs, cells) => Object.fromEntries(pairs.map((p, i) => [['now', 'pair', 'good', 'kept'][i], cells(p, i)]))
const match = ([a, b], players) => (b >= players ? `${a} has the evening off` : a >= players ? `${b} has the evening off` : `${a} plays ${b}`)

export default {
  rank: 17018,
  title: 'Everybody plays everybody once',
  known: ['round-robin tournament schedule', 'circle method'],
  also: ['everybody plays everybody', 'one-factorization of a complete graph', 'fixture list', 'league calendar'],
  level: 'medium',
  sections: ['games'],
  parts: { 'advanced-graphs': 'build-a-network' },
  tags: ['graph', 'maths', 'remainders'],
  topics: ['graphs'],
  about: 'Make a plan for a badminton club: each one plays every other one once, at most one match an evening, in as few evenings as possible.',

  task: [
    'In a badminton club there are `players` people, and each one wants to play against every other one exactly once. They meet in the evenings. There are enough courts for everybody, but nobody plays more than one match in an evening.',
    'Make a plan that needs **as few evenings as possible**. Return it as a table: `plan[e][p]` is the opponent of player `p` in evening `e`, or `-1` if `p` has the evening off. Players and evenings are counted from 0.',
    'There are many such plans, and each one is right.',
  ],
  call: {
    name: 'makePlan',
    takes: { players: { type: 'int', label: 'Players', min: 2, max: 500, most: 8 } },
    gives: 'int[][]',
  },
  same(got, want, { players }) {
    const evenings = players - 1 + (players % 2)
    if (!Array.isArray(got) || got.length !== evenings) return false
    const met = new Uint8Array(players * players)
    let matches = 0
    for (const row of got) {
      if (!Array.isArray(row) || row.length !== players) return false
      for (let p = 0; p < players; p++) {
        const q = row[p]
        if (q === -1) continue
        if (!Number.isInteger(q) || q < 0 || q >= players || q === p || row[q] !== p || met[p * players + q]) return false
        met[p * players + q] = 1
        matches++
      }
    }
    return matches === players * (players - 1)
  },
  examples: [
    { in: { players: 6 }, out: [[5, 4, 3, 2, 1, 0], [1, 0, 4, 5, 2, 3], [2, 5, 0, 4, 3, 1], [3, 2, 1, 0, 5, 4], [4, 3, 5, 1, 0, 2]], why: 'Three matches each evening, and everybody has five opponents. So it cannot be done in fewer than five evenings. Each column holds all numbers but its own.' },
    { in: { players: 3 }, out: [[-1, 2, 1], [1, 0, -1], [2, -1, 0]], why: 'With three players only one match is possible in an evening, and one player has to watch. Three matches need three evenings.' },
    { in: { players: 2 }, out: [[1, 0]], why: 'One match, one evening.' },
  ],
  limits: [
    { is: '2 to 500 players', so: 'That makes up to 124,750 matches. Trying and going back does not get through so many.' },
    { is: 'One row for each evening, one number for each player', so: 'Writing that down is n² work already. A rule that says at once who plays whom needs no more.' },
  ],
  hints: [
    'How many evenings does it take at least? Think of one player with an even number of players, and of all matches together with an odd number.',
    'With an odd number add somebody who does not exist. Whoever should play against this one has the evening off. So only even numbers are left.',
    'Put all at a long table, two rows face to face. Who sits opposite plays. Then everybody moves on by one seat, but one has to stay. Why?',
  ],
  asks: {
    views: { plan: PLAN },
    *steps({ players }) {
      const good = [[5, 4, 3, 2, 1, 0], [1, 0, 4, 5, 2, 3], [2, 5, 0, 4, 3, 1], [3, 2, 1, 0, 5, 4], [4, 3, 5, 1, 0, 2]]
      yield { say: 'Six players, 0 to 5. Each has five opponents and plays one of them in an evening. So five evenings are needed.', plan: sheet(players, []) }
      yield { say: 'Evening 1: 0 plays 5, 1 plays 4 and 2 plays 3. The numbers stand for each of the two.', plan: sheet(players, good.slice(0, 1), { now: [[0, 0], [0, 5]], pair: [[0, 1], [0, 4]], good: [[0, 2], [0, 3]] }) }
      yield { say: 'The whole plan. Look at column 0: it holds 5, 1, 2, 3 and 4, everybody once. The other columns are like that too.', plan: sheet(players, good, { now: upTo(5).map((e) => [e, 0]) }) }
    },
  },
  hidden: [
    { name: 'Four players', in: { players: 4 }, breaks: 'Moving everybody at the table, so that nobody stays. Then the same two meet again after two evenings.', catches: ['Nobody stays at the table', 'Needs as many evenings as players'] },
    { name: 'Five players', in: { players: 5 }, breaks: 'Forgetting who has the evening off. With five players only two matches are possible, and it takes five evenings.', catches: ['Stays at the table with an odd number too', 'Writes 0 for an evening off'] },
    { name: 'Seven players', in: { players: 7 }, breaks: 'Calling the one who does not exist by its number. There is no player 7, so -1 belongs there.', catches: ['Writes the number of somebody who does not exist'] },
    { name: 'Eight players', in: { players: 8 }, breaks: 'One evening more than needed. In each of the seven evenings everybody has to play.', catches: ['Needs as many evenings as players', 'The last player never plays'] },
    { name: 'Ten players', in: { players: 10 }, breaks: 'Always taking the first two who are free and have not met. In the end some are left who have met already.', catches: ['Takes the first free pair and never goes back'] },
    { name: 'Eleven players', in: { players: 11 }, breaks: 'Believing that an odd number is easier. Everybody has one evening off, and never two at once.', catches: ['Takes the first free pair and never goes back', 'Stays at the table with an odd number too'] },
    { name: 'Fourteen players', in: { players: 14 }, breaks: 'Going back only one match. Here the trial has to take back more than a thousand matches.', catches: ['Nobody stays at the table', 'Takes the first free pair and never goes back'] },
    { name: 'One hundred players', size: 100, make: (r, n) => ({ players: n }), breaks: 'Trying and going back. Already with one hundred players this does not come to an end.', catches: ['try-and-go-back', 'Needs as many evenings as players'] },
    { name: 'Largest size', size: 500, make: (r, n) => ({ players: n }), breaks: 'Trying and going back, or looking through the whole plan for each match to see who has met.', catches: ['try-and-go-back', 'Nobody stays at the table', 'The last player never plays'] },
    { name: 'Largest odd size', size: 499, make: (r, n) => ({ players: n }), breaks: 'Mixing up the numbers when one is missing. There are 499 evenings, and each player has one of them off.', catches: ['try-and-go-back', 'Stays at the table with an odd number too', 'Writes the number of somebody who does not exist'] },
  ],
  random: (r, n) => ({ players: n ?? r.int(2, 8) }),
  worst: (n) => ({ players: n }),

  approaches: [
    {
      id: 'try-and-go-back',
      name: 'Fill in one match after the other and go back',
      time: 'O(n^(n²))', space: 'O(n²)',
      growth: false,
      cost: 'There are about half of n² matches, and for each up to n opponents can be tried. Ten players need a few hundred looks, 24 need four million, and a hundred never come to an end.',
      idea: [
        'With an odd number add a player who does not exist. Then everybody plays each evening.',
        'Take the evenings in order. Look for the first player who is still free, and for the first opponent behind who is free too and was not met before. Write both down and go on with the next free player.',
        'If there is no such opponent, an earlier choice was bad. Take back the last match and try the next opponent for it. If there is none either, take back one more.',
      ],
      right: 'Every match has a smaller number, and it is always the first free one of its evening. So each plan can be reached by these choices, and going back tries all of them one after the other. As a plan exists, one is found at some time.',
      use: 'For a handful of players, or if there are wishes such as “0 and 3 not on the first evening”, which no rule takes into account.',
      views: { plan: PLAN },
      *steps({ players }) {
        const size = players + (players % 2), plan = upTo(size - 1).map(() => Array(size).fill(undefined)), met = upTo(size).map(() => Array(size).fill(false)), done = []
        let evening = 0, start = 0
        while (evening < size - 1) {
          const row = plan[evening], a = row.indexOf(undefined)
          if (a < 0) { evening++; start = 0; continue }
          let b = Math.max(start, a + 1)
          while (b < size && (row[b] !== undefined || met[a][b])) b++
          if (b < size) {
            row[a] = b; row[b] = a; met[a][b] = true; done.push([evening, a, b]); start = 0
            yield { at: 'play', say: b < players ? `Evening ${evening + 1}: ${a} is free and plays ${b}.` : `Evening ${evening + 1}: ${a} has the evening off.`, vars: { a, b }, plan: sheet(players, plan, { now: [[evening, a], ...(b < players ? [[evening, b]] : [])] }) }
          } else {
            const free = upTo(size).filter((x) => x > a && row[x] === undefined && x < players), [e, c, d] = done.pop()
            const say = `Evening ${evening + 1}: for ${a} ${free.length ? `only ${list(free)} ${free.length > 1 ? 'are' : 'is'} left, met already` : 'nobody is left'}. Take back ${c < players && d < players ? `${c} and ${d}` : `the free evening of ${Math.min(c, d)}`}.`
            plan[e][c] = plan[e][d] = undefined; met[c][d] = false; evening = e; start = d + 1
            yield { at: 'back', say, vars: {}, plan: sheet(players, plan, { bad: [[e, c], ...(d < players ? [[e, d]] : [])] }) }
          }
        }
        yield { at: 'end', say: 'All evenings are full. Everybody has met everybody.', vars: {}, plan: sheet(players, plan) }
        return plan.map((row) => row.slice(0, players).map((x) => (x < players ? x : -1)))
      },
      code: {
        python: `
def make_plan(players):
    size = players + players % 2
    plan = [[-1] * size for _ in range(size - 1)]
    met = [[False] * size for _ in range(size)]
    done, evening, start = [], 0, 0

    while evening < size - 1:
        row = plan[evening]
        if -1 not in row:
            evening, start = evening + 1, 0
            continue
        a = row.index(-1)
        b = max(start, a + 1)
        while b < size and (row[b] != -1 or met[a][b]):
            b += 1
        if b < size:
            row[a], row[b] = b, a              #@ play
            met[a][b] = True
            done.append((evening, a, b))
            start = 0
        else:
            evening, a, b = done.pop()         #@ back
            plan[evening][a] = plan[evening][b] = -1
            met[a][b] = False
            start = b + 1
    return [[b if b < players else -1 for b in row[:players]] for row in plan]  #@ end
`,
        js: `
function makePlan(players) {
  const size = players + (players % 2);
  const plan = Array.from({ length: size - 1 }, () => Array(size).fill(-1));
  const met = Array.from({ length: size }, () => Array(size).fill(false));
  const done = [];
  let evening = 0, start = 0;

  while (evening < size - 1) {
    const row = plan[evening], a = row.indexOf(-1);
    if (a < 0) {
      evening++;
      start = 0;
      continue;
    }
    let b = Math.max(start, a + 1);
    while (b < size && (row[b] !== -1 || met[a][b])) b++;
    if (b < size) {
      row[a] = b;                              //@ play
      row[b] = a;
      met[a][b] = true;
      done.push([evening, a, b]);
      start = 0;
    } else {
      const [e, c, d] = done.pop();            //@ back
      plan[e][c] = plan[e][d] = -1;
      met[c][d] = false;
      evening = e;
      start = d + 1;
    }
  }
  return plan.map((row) => row.slice(0, players).map((b) => (b < players ? b : -1))); //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] makePlan(int players) {
    int size = players + players % 2;
    int[][] plan = new int[size - 1][size];
    for (int[] row : plan) Arrays.fill(row, -1);
    boolean[][] met = new boolean[size][size];
    ArrayDeque<int[]> done = new ArrayDeque<>();
    int evening = 0, start = 0;

    while (evening < size - 1) {
      int[] row = plan[evening];
      int a = 0;
      while (a < size && row[a] != -1) a++;
      if (a == size) {
        evening++;
        start = 0;
        continue;
      }
      int b = Math.max(start, a + 1);
      while (b < size && (row[b] != -1 || met[a][b])) b++;
      if (b < size) {
        row[a] = b;                            //@ play
        row[b] = a;
        met[a][b] = true;
        done.push(new int[] {evening, a, b});
        start = 0;
      } else {
        int[] last = done.pop();               //@ back
        evening = last[0];
        plan[evening][last[1]] = plan[evening][last[2]] = -1;
        met[last[1]][last[2]] = false;
        start = last[2] + 1;
      }
    }
    int[][] out = new int[size - 1][];
    for (int e = 0; e < size - 1; e++) {
      out[e] = Arrays.copyOf(plan[e], players);
      for (int p = 0; p < players; p++) if (out[e][p] == players) out[e][p] = -1;
    }
    return out;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> makePlan(int players) {
  int size = players + players % 2;
  vector<vector<int>> plan(size - 1, vector<int>(size, -1));
  vector<vector<char>> met(size, vector<char>(size, 0));
  vector<vector<int>> done;
  int evening = 0, start = 0;

  while (evening < size - 1) {
    vector<int>& row = plan[evening];
    int a = find(row.begin(), row.end(), -1) - row.begin();
    if (a == size) {
      evening++;
      start = 0;
      continue;
    }
    int b = max(start, a + 1);
    while (b < size && (row[b] != -1 || met[a][b])) b++;
    if (b < size) {
      row[a] = b;                              //@ play
      row[b] = a;
      met[a][b] = 1;
      done.push_back({evening, a, b});
      start = 0;
    } else {
      vector<int> last = done.back();          //@ back
      done.pop_back();
      evening = last[0];
      plan[evening][last[1]] = plan[evening][last[2]] = -1;
      met[last[1]][last[2]] = 0;
      start = last[2] + 1;
    }
  }
  for (vector<int>& row : plan) {
    row.resize(players);
    for (int& b : row) if (b == players) b = -1;
  }
  return plan;                                 //@ end
}
`,
      },
    },
    {
      id: 'move-round-the-table',
      name: 'One stays, all others move one seat on',
      time: 'O(n²)', space: 'O(n)',
      cost: 'In each of the n evenings n seats are read, and n people move. That is about n² of both, as much as writing down the plan. Besides the plan only the list of the seats is needed.',
      idea: [
        'With an odd number add one who does not exist, so that the number is even. Put all at a long table with two rows. Who sits opposite plays, and whoever has the one who does not exist has the evening off.',
        'For the next evening player 0 stays. All others move on by one seat round the table, past player 0.',
        'In the list `seat` the first row stands from the front, and the second one from the back. So seat `i` is opposite seat `size - 1 - i`. Moving on means: the last one in the list goes to place 1.',
      ],
      right: 'Those who move always stay the same number of seats apart. Count round the table, past player 0: one pair of opposite seats is 1 apart, the next one 3, then 5 and so on, and the other way round 2, 4, 6. No number comes twice. So two players fit only one pair of seats, and they sit there once in a round. Player 0 has everybody opposite once. And with one match for everybody in each evening it cannot be done faster.',
      use: 'When you make the plan by hand. That is how clubs have done it for more than a hundred years.',
      views: { table: TABLE, plan: PLAN },
      *steps({ players }) {
        const size = players + (players % 2), plan = [], name = (x) => (x < players ? `${x}` : '–')
        let seat = upTo(size)
        const half = size / 2, draw = (tone = {}) => ({ rows: [seat.slice(0, half).map(name), seat.slice(half).reverse().map(name)], tone })
        yield { at: 'seats', say: `Everybody sits down, first along one side and back on the other.${players % 2 ? ' One seat stays empty.' : ''}`, vars: {}, table: draw(), plan: sheet(players, plan) }
        for (let evening = 0; evening < size - 1; evening++) {
          const row = Array(players).fill(-1), pairs = upTo(half).map((i) => [seat[i], seat[size - 1 - i]])
          for (const [a, b] of pairs) if (a < players && b < players) { row[a] = b; row[b] = a }
          plan.push(row)
          const off = pairs.find((p) => p.some((x) => x >= players)), real = pairs.filter((p) => p !== off)
          yield { at: 'pairs', say: `Evening ${evening + 1}: ${list(real.map((p) => match(p, players)))}.${off ? ` ${match(off, players)}.` : ''}`, vars: {}, table: draw(colours(pairs, (_, i) => [[0, i], [1, i]])), plan: sheet(players, plan, colours(pairs, (p) => p.filter((x) => x < players).map((x) => [evening, x]))) }
          if (evening === size - 2) break
          seat = [seat[0], seat[size - 1], ...seat.slice(1, -1)]
          yield { at: 'move', say: evening ? 'All but 0 move on by one seat.' : `Player 0 stays. All others move on by one seat, so ${name(seat[1]) === '–' ? 'the empty seat' : name(seat[1])} is now beside 0.`, vars: {}, table: draw({ kept: [[0, 0]], pair: [[0, 1]] }), plan: sheet(players, plan) }
        }
        yield { at: 'end', say: 'One more move, and all would sit as in the beginning. The plan is done.', vars: {}, table: draw(), plan: sheet(players, plan) }
        return plan
      },
      code: {
        python: `
def make_plan(players):
    size = players + players % 2
    seat = list(range(size))                   #@ seats
    plan = []
    for evening in range(size - 1):
        row = [-1] * players
        for i in range(size // 2):
            a, b = seat[i], seat[size - 1 - i]
            if a < players and b < players:
                row[a], row[b] = b, a          #@ pairs
        plan.append(row)
        seat = [seat[0], seat[-1]] + seat[1:-1]   #@ move
    return plan                                #@ end
`,
        js: `
function makePlan(players) {
  const size = players + (players % 2);
  let seat = Array.from({ length: size }, (_, i) => i); //@ seats
  const plan = [];
  for (let evening = 0; evening < size - 1; evening++) {
    const row = Array(players).fill(-1);
    for (let i = 0; i < size / 2; i++) {
      const a = seat[i], b = seat[size - 1 - i];
      if (a < players && b < players) {
        row[a] = b;                            //@ pairs
        row[b] = a;                            //@ pairs
      }
    }
    plan.push(row);
    seat = [seat[0], seat[size - 1], ...seat.slice(1, -1)]; //@ move
  }
  return plan;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] makePlan(int players) {
    int size = players + players % 2;
    int[] seat = new int[size];
    for (int i = 0; i < size; i++) seat[i] = i; //@ seats
    int[][] plan = new int[size - 1][players];
    for (int[] row : plan) {
      Arrays.fill(row, -1);
      for (int i = 0; i < size / 2; i++) {
        int a = seat[i], b = seat[size - 1 - i];
        if (a < players && b < players) {
          row[a] = b;                          //@ pairs
          row[b] = a;                          //@ pairs
        }
      }
      int last = seat[size - 1];               //@ move
      for (int i = size - 1; i > 1; i--) seat[i] = seat[i - 1]; //@ move
      seat[1] = last;                          //@ move
    }
    return plan;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<vector<int>> makePlan(int players) {
  int size = players + players % 2;
  vector<int> seat(size);
  iota(seat.begin(), seat.end(), 0);           //@ seats
  vector<vector<int>> plan;
  for (int evening = 0; evening < size - 1; evening++) {
    vector<int> row(players, -1);
    for (int i = 0; i < size / 2; i++) {
      int a = seat[i], b = seat[size - 1 - i];
      if (a < players && b < players) {
        row[a] = b;                            //@ pairs
        row[b] = a;                            //@ pairs
      }
    }
    plan.push_back(row);
    rotate(seat.begin() + 1, seat.end() - 1, seat.end()); //@ move
  }
  return plan;                                 //@ end
}
`,
      },
    },
    {
      id: 'sum-of-the-two-numbers',
      name: 'The sum of the two numbers decides the evening',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of about n evenings the opponent of each player is worked out with one subtraction. That makes n² of them, and nothing is stored but the plan.',
      idea: [
        'Let `m` be the number of evenings: `players` if it is odd, otherwise one less. So `m` is always odd. Take the players 0 to `m - 1`.',
        'Two of them play in the evening `e` if their sum leaves the remainder `e` when divided by `m`. So the opponent of `a` is `b = (e - a) mod m`.',
        'For one player this gives the player itself. With an even number this one plays against the last player, `m`, whom the rule has left out. With an odd number this one has the evening off.',
      ],
      right: 'The sum of two players has one remainder only, so they meet in exactly one evening. And in an evening there is exactly one `b` for each `a`. Twice `a` leaves another remainder for each `a`, as `m` is odd. So everybody is the one left over in exactly one evening, and the last player meets everybody once.',
      use: 'When you want to know only who plays whom in evening 37, without making the 36 before. And when memory is short.',
      views: { plan: PLAN },
      *steps({ players }) {
        const m = players - 1 + (players % 2), plan = []
        yield { at: 'rule', say: `There are m = ${m} evenings. Players a and b meet when a + b leaves the remainder of this evening. Evening 1 has the remainder 0.`, vars: { m }, plan: sheet(players, plan) }
        for (let e = 0; e < m; e++) {
          const row = Array(players).fill(undefined), pairs = []
          let alone = -1
          for (let a = 0; a < m; a++) { const b = (e - a + m) % m; if (b === a) alone = a; else { row[a] = b; if (a < b) pairs.push([a, b]) } }
          plan.push(row)
          if (pairs.length) yield { at: 'other', say: `Evening ${e + 1}, remainder ${e}: ${list(pairs.slice(0, 3).map(([a, b]) => `${a} + ${b} = ${a + b}`))}${pairs.length > 3 ? ' and so on' : ''}. They play.`, vars: { m, e }, plan: sheet(players, plan, { now: pairs.flat().map((p) => [e, p]) }) }
          row[alone] = -1
          if (players > m) { row[alone] = m; row[m] = alone }
          yield { at: players > m ? ['itself', 'guest'] : 'itself', say: `${alone} + ${alone} = ${2 * alone} has the remainder ${e} too. ${players > m ? `So ${alone} plays the last one, ${m}.` : `So ${alone} has the evening off.`}`, vars: { m, e }, plan: sheet(players, plan, { pair: [[e, alone], ...(players > m ? [[e, m]] : [])] }) }
        }
        yield { at: 'end', say: 'Each remainder had its evening. The plan is done.', vars: { m }, plan: sheet(players, plan) }
        return plan
      },
      code: {
        python: `
def make_plan(players):
    m = players if players % 2 == 1 else players - 1    #@ rule
    plan = []
    for e in range(m):
        row = [-1] * players
        for a in range(m):
            b = (e - a) % m                    #@ other itself
            if b != a:
                row[a] = b                     #@ other
            elif players > m:
                row[a], row[m] = m, a          #@ guest
        plan.append(row)
    return plan                                #@ end
`,
        js: `
function makePlan(players) {
  const m = players % 2 === 1 ? players : players - 1; //@ rule
  const plan = [];
  for (let e = 0; e < m; e++) {
    const row = Array(players).fill(-1);
    for (let a = 0; a < m; a++) {
      const b = (e - a + m) % m;               //@ other itself
      if (b !== a) {
        row[a] = b;                            //@ other
      } else if (players > m) {
        row[a] = m;                            //@ guest
        row[m] = a;                            //@ guest
      }
    }
    plan.push(row);
  }
  return plan;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] makePlan(int players) {
    int m = players % 2 == 1 ? players : players - 1; //@ rule
    int[][] plan = new int[m][players];
    for (int e = 0; e < m; e++) {
      int[] row = plan[e];
      Arrays.fill(row, -1);
      for (int a = 0; a < m; a++) {
        int b = (e - a + m) % m;               //@ other itself
        if (b != a) {
          row[a] = b;                          //@ other
        } else if (players > m) {
          row[a] = m;                          //@ guest
          row[m] = a;                          //@ guest
        }
      }
    }
    return plan;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> makePlan(int players) {
  int m = players % 2 == 1 ? players : players - 1; //@ rule
  vector<vector<int>> plan;
  for (int e = 0; e < m; e++) {
    vector<int> row(players, -1);
    for (int a = 0; a < m; a++) {
      int b = (e - a + m) % m;                 //@ other itself
      if (b != a) {
        row[a] = b;                            //@ other
      } else if (players > m) {
        row[a] = m;                            //@ guest
        row[m] = a;                            //@ guest
      }
    }
    plan.push_back(row);
  }
  return plan;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Nobody stays at the table', js: tableWith({ move: '[seat[size - 1], ...seat.slice(0, -1)]' }) },
    { name: 'Stays at the table with an odd number too', js: tableWith({ size: 'players', evenings: 'players - 1 + (players % 2)' }) },
    { name: 'Writes the number of somebody who does not exist', js: tableWith({ rest: 'true' }) },
    { name: 'Writes 0 for an evening off', js: tableWith({ off: '0' }) },
    { name: 'Needs as many evenings as players', js: sumWith({ m: 'players' }) },
    { name: 'The last player never plays', js: sumWith({ m: 'players % 2 === 1 ? players : players - 1' }) },
    { name: 'Takes the first free pair and never goes back', js: `
function makePlan(players) {
  const met = Array.from({ length: players }, () => Array(players).fill(false)), plan = [];
  let open = players * (players - 1) / 2;
  while (open > 0) {
    const row = Array(players).fill(-1);
    for (let a = 0; a < players; a++) {
      for (let b = a + 1; b < players && row[a] === -1; b++) {
        if (row[b] === -1 && !met[a][b]) { row[a] = b; row[b] = a; met[a][b] = true; open--; }
      }
    }
    plan.push(row);
  }
  return plan;
}
` },
  ],
  mistakes: [
    { title: 'Nobody stays', text: 'If all move, two who sit opposite come back to the two seats after half a round, only with their sides changed. They meet twice, and others never. With an even number one has to stay.', wrong: 'Nobody stays at the table', shows: { players: 4 } },
    { title: 'Simple, but one evening too long', text: 'The rule with the sum also works if you divide by `players`. But with an even number two players have the evening off again and again, and it takes one evening more than needed.', wrong: 'Needs as many evenings as players', shows: { players: 4 } },
    { title: 'Always the first that fits', text: 'It begins well, but with six players two are left over in the second evening who have met already. Either go back and choose again, or take a rule that never gets stuck.', wrong: 'Takes the first free pair and never goes back', shows: { players: 6 } },
    { title: 'The evening off', text: 'With an odd number somebody has to rest in each evening. The seat that belongs to nobody must not get into the plan as a number. Write -1 there, and not 0, because 0 is a player.', wrong: 'Writes 0 for an evening off', shows: { players: 3 } },
  ],
  questions: [
    { q: 'Why can it not be done in fewer evenings?', a: 'With an even number everybody has n - 1 opponents and meets one in an evening. With an odd number one always rests, so at most (n - 1) / 2 matches are possible in an evening. There are n · (n - 1) / 2 matches, and that makes n evenings.' },
    { q: 'What does this have to do with graphs?', a: 'Draw a point for each player and a link for each match. Each evening is a set of links that share no point. Giving each link an evening means colouring the links, so that no two of one colour meet in a point.' },
    { q: 'What if they all want to play twice, at home and away?', a: 'Use the plan a second time and change the sides. To make sure that nobody plays at home for weeks, clubs let the sides change in a fixed pattern. Two in a row cannot be avoided for everybody, but it has to happen only rarely.' },
    { q: 'Why does the trial work so well with 8 or 16 players?', a: 'With a power of two the first free pair always fits. In evening `e` player `a` then meets `a xor (e + 1)`. With 6, 10 or 12 players this pattern has gaps, and the search has to go back.' },
  ],
  related: ['is-nobody-in-two-pairs', 'most-pairs-between-two-sides', 'is-the-colouring-allowed', 'order-in-which-each-beat-the-next', 'rotate-a-list-by-k'],
}

// The round at the table with one thing changed, for the answers that are wrong
function tableWith({ size = 'players + (players % 2)', evenings = 'size - 1', rest = 'a < players && b < players', off = '-1', move = '[seat[0], seat[size - 1], ...seat.slice(1, -1)]' }) {
  return `
function makePlan(players) {
  const size = ${size};
  let seat = Array.from({ length: size }, (_, i) => i);
  const plan = [];
  for (let evening = 0; evening < ${evenings}; evening++) {
    const row = Array(players).fill(${off});
    for (let i = 0; i < size >> 1; i++) {
      const a = seat[i], b = seat[size - 1 - i];
      if (${rest}) { if (a < players) row[a] = b; if (b < players) row[b] = a; }
    }
    plan.push(row);
    seat = ${move};
  }
  return plan;
}
`
}
// The rule with the sum, and nobody thinks of the one who is left over
function sumWith({ m }) {
  return `
function makePlan(players) {
  const m = ${m}, plan = [];
  for (let e = 0; e < m; e++) {
    const row = Array(players).fill(-1);
    for (let a = 0; a < m; a++) {
      const b = (e - a + m) % m;
      if (b !== a) row[a] = b;
    }
    plan.push(row);
  }
  return plan;
}
`
}
