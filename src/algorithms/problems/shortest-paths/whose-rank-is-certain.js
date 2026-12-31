const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))

const FIRST = '1,4,3,1,4,5,1,0,0,5,5,2'
const map = (n, games, more = {}) => ({ nodes: upTo(n), edges: games, ...(String(games) === FIRST ? { pos: [[1.75, 1.2], [0.9, 0.6], [3.5, 0.6], [0, 0.6], [1.75, 0], [2.6, 0.6]] } : {}), ...more })
const nextOf = (n, games) => { const next = upTo(n).map(() => []); for (const [a, b] of games) next[a].push(b); return next }
const turned = (games) => games.map(([a, b]) => [b, a])
const reach = (next, start) => { const seen = new Set([start]), way = [start]; for (const p of way) for (const q of next[p]) if (!seen.has(q)) { seen.add(q); way.push(q) } return way.slice(1).sort((a, b) => a - b) }

export default {
  rank: 459,
  title: 'Whose rank is certain',
  known: ['transitive closure', "Kahn's algorithm", 'topological sort'],
  also: ['determine the ranking from match results', 'comparable with all others in a partial order'],
  level: 'medium',
  tags: ['graph', 'topological order', 'depth-first search', 'matrix'],
  topics: ['graph-traversal', 'topological-sort', 'floyd-warshall'],
  about: 'In an arm wrestling club the stronger one always wins. Not everybody has met everybody. For how many is the place in the ranking certain all the same?',

  task: [
    'In an arm wrestling club there are `n` players, numbered from 0 to `n - 1`. All of them are of different strength, and the stronger one always wins. So there is one true ranking, from place 1 to place `n`.',
    'You only know some of the bouts. An entry `[winner, loser]` in `games` says who won. The results never contradict each other, and two players may have met several times.',
    'The place of a player is certain if it is the same in every ranking that fits the results. Return how many players have a certain place.',
  ],
  call: {
    name: 'certainPlaces',
    takes: {
      n: { type: 'int', label: 'Players', min: 1, max: 2000, most: 6 },
      games: { type: 'int[][]', label: 'Bouts (winner, loser)', min: 0, max: 1999, least: 0, upTo: 10000, most: 9 },
    },
    gives: 'int',
    valid({ n, games }) {
      if (games.some((g) => g.length !== 2)) return 'Each bout needs a winner and a loser, such as [0, 3].'
      const no = games.flat().find((x) => x >= n)
      if (no !== undefined) return `There is no player ${no}. With ${n} players the last one is ${n - 1}.`
      if (games.some(([a, b]) => a === b)) return 'A bout needs two different players.'
      const next = nextOf(n, games), open = Array(n).fill(0)
      for (const [, b] of games) open[b]++
      const free = upTo(n).filter((i) => !open[i])
      for (const p of free) for (const q of next[p]) if (--open[q] === 0) free.push(q)
      if (free.length < n) return 'These results contradict each other: following the winners, you go round in a circle.'
    },
  },
  examples: [
    { in: { n: 6, games: [[1, 4], [3, 1], [4, 5], [1, 0], [0, 5], [5, 2]] }, out: 4, why: 'The ranking is 3, 1, then 0 and 4 in some order, then 5 and 2. Only 0 and 4 could change places.' },
    { in: { n: 4, games: [[0, 1], [2, 3]] }, out: 0, why: 'Nobody knows how the first two compare with the other two. Every player could have several places.' },
    { in: { n: 3, games: [[2, 1], [1, 0], [2, 0]] }, out: 3, why: 'There is only one ranking: 2, 1, 0. The third bout tells nothing new.' },
  ],
  limits: [
    { is: '1 to 2,000 players', so: 'The rankings that are possible cannot be listed. Already 20 players can stand in more than two quintillion orders.' },
    { is: '0 to 10,000 bouts', so: 'Most pairs have never met. A search along the bouts from each player looks at up to 20 million of them.' },
  ],
  hints: [
    'Player 3 beat 1, and 1 beat 4. What do you know about 3 and 4, although they have never met?',
    'Suppose you know that exactly 2 players are weaker than somebody, and exactly 3 are stronger. When does this fix the place?',
    'Strike off players who are not beaten by anybody still there. What does it mean if at some moment there is only one such player?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'arrow: from the winner to the loser', directed: true } },
    *steps({ n, games }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, map: map(n, games, { tone, paths }) })
      yield draw('Six players and six bouts. The arrow from 3 to 1 says: 3 has beaten 1.')
      yield draw('3 and 5 have never met. But 3 beat 1, 1 beat 4, and 4 beat 5. So 3 is stronger than 5.', { good: [3], pair: [1, 4], kept: [5] }, { good: [[3, 1], [1, 4], [4, 5]] })
      yield draw('Player 5: four are stronger, 3, 1, 4 and 0. One is weaker, 2. That makes all others, so 5 has place 5.', { now: [5], pair: [3, 1, 4, 0], good: [2] })
      yield draw('Player 4: 3 and 1 are stronger, 5 and 2 are weaker. But nothing is known about 0.', { now: [4], pair: [3, 1], good: [5, 2], bad: [0] })
      yield draw('4 could be third or fourth, and the same goes for 0. The other four places are certain: the answer is 4.', { good: [3, 1, 5, 2], bad: [0, 4] })
    },
  },
  cases: [
    { name: 'One player', in: { n: 1, games: [] } },
    { name: 'No bouts', in: { n: 3, games: [] } },
    { name: 'A chain, told in the wrong order', in: { n: 5, games: [[1, 4], [4, 2], [0, 3], [3, 1]] } },
    { name: 'One player has never wrestled', in: { n: 4, games: [[0, 1], [1, 2]] } },
    { name: 'Only the best one is certain', in: { n: 4, games: [[2, 0], [2, 1], [2, 3], [0, 1]] } },
    { name: 'Only the last one is certain', in: { n: 5, games: [[0, 4], [1, 4], [2, 3], [3, 4]] } },
    { name: 'The same bout three times', in: { n: 3, games: [[1, 0], [1, 0], [1, 0], [0, 2]] } },
    { name: 'A side branch in the middle', in: { n: 5, games: [[0, 1], [1, 2], [2, 3], [0, 4]] } },
    { name: 'Two pairs behind each other', in: { n: 6, games: [[0, 2], [1, 2], [2, 3], [3, 4], [3, 5]] } },
    { name: 'A shortcut past the middle', in: { n: 5, games: [[4, 3], [3, 2], [2, 1], [1, 0], [4, 1], [3, 0]] } },
  ],
  large: [100, 2000],
  random(r, n = r.int(2, 6)) {
    const big = n > 8, rank = r.shuffle(upTo(n)), games = []
    if (big) { for (let i = 1; i < n; i++) if (r.chance(0.8)) games.push([i - 1, i]); while (games.length < 4 * n) { const a = r.int(0, n - 2), b = r.int(a + 1, Math.min(n - 1, a + 6)); games.push([a, b]) } } else for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (games.length < 9 && r.chance(b === a + 1 ? 0.75 : 0.3)) games.push([a, b])
    return { n, games: r.shuffle(games).map(([a, b]) => [rank[a], rank[b]]) }
  },
  worst(n) {
    const chain = upTo(n - 1).filter((i) => i % 7 !== 3).map((i) => [i, i + 1])
    return { n, games: [...chain, ...upTo(5 * n - chain.length).map((i) => [i % (n - 9), (i % (n - 9)) + 2 + (i % 5)])] }
  },

  approaches: [
    {
      id: 'who-beats-whom',
      name: 'A table: who is stronger than whom',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'For each of the n players in the middle, all n² pairs of others are looked at. With 2,000 players that is 8 billion.',
      idea: [
        'Make a table with a 1 in row `a`, column `b` if `a` is stronger than `b`. At first it holds only the bouts.',
        'If `a` is stronger than `m`, and `m` is stronger than `b`, then `a` is stronger than `b`. Take one player after the other as the one in the middle and fill in everything that follows.',
        'Then count for each player the ones in the row, who are weaker, and the ones in the column, who are stronger. If both together make `n - 1`, all others are compared, and the place is certain.',
      ],
      right: 'Along a chain of bouts strength only goes down, so every 1 is true. After all players were in the middle, no chain is missing. And if two players are not joined by a chain, both orders are possible, so neither has a certain place.',
      use: 'When you also want to look up who is stronger for any two players. For the number alone it is too much work.',
      views: { map: { type: 'graph', label: 'arrow: from the winner to the loser', directed: true }, table: { type: 'grid', label: '1: the row is stronger than the column' } },
      *steps({ n, games }) {
        const beats = upTo(n).map(() => Array(n).fill('')), counts = []
        for (const [a, b] of games) beats[a][b] = 1
        const draw = (at, say, vars, cells, spots) => ({ at, say, vars, map: map(n, games, { tone: spots }), table: { rows: beats, top: upTo(n), left: upTo(n), tone: cells } })
        yield draw('begin', games.length ? `Write the bouts into the table. Row ${games[0][0]}, column ${games[0][1]} gets a 1, because ${games[0][0]} has beaten ${games[0][1]}.` : 'There are no bouts, so the table stays empty.', {}, {}, {})
        for (let m = 0; m < n; m++) {
          const fresh = []
          for (let a = 0; a < n; a++) if (beats[a][m]) for (let b = 0; b < n; b++) if (beats[m][b] && !beats[a][b]) { beats[a][b] = 1; fresh.push([a, b]) }
          yield draw(fresh.length ? ['middle', 'new'] : 'middle', fresh.length ? `Player ${m} in the middle. New: ${fresh.slice(0, 4).map(([a, b]) => `${a} is stronger than ${b}`).join(', ')}${fresh.length > 4 ? ` and ${fresh.length - 4} more` : ''}.` : `Player ${m} in the middle. Nothing new follows.`, { m }, { pair: [...upTo(n).filter((a) => beats[a][m]).map((a) => [a, m]), ...upTo(n).filter((b) => beats[m][b]).map((b) => [m, b])], now: fresh }, { now: [m] })
        }
        for (let p = 0; p < n; p++) {
          const below = upTo(n).filter((b) => beats[p][b]), above = upTo(n).filter((a) => beats[a][p]), sure = below.length + above.length === n - 1
          if (sure) counts.push(p)
          yield draw(sure ? ['count', 'sure'] : 'count', `Player ${p}: ${below.length} in the row, ${above.length} in the column, together ${below.length + above.length} of ${n - 1}. ${sure ? `Place ${above.length + 1} is certain.` : 'Not certain.'}`, { certain: counts.length }, { [sure ? 'good' : 'bad']: [...below.map((b) => [p, b]), ...above.map((a) => [a, p])] }, { now: [p], good: counts.filter((x) => x !== p) })
        }
        yield draw('end', `${counts.length ? `Certain ${counts.length === 1 ? 'is the place of' : 'are the places of'} ${list(counts)}` : 'No place is certain'}. The answer is ${counts.length}.`, { certain: counts.length }, {}, { good: counts })
        return counts.length
      },
      code: {
        python: `
def certain_places(n, games):
    stronger = [[False] * n for _ in range(n)]    #@ begin
    for winner, loser in games:
        stronger[winner][loser] = True            #@ begin

    for m in range(n):                            #@ middle
        for a in range(n):
            if not stronger[a][m]:
                continue
            for b in range(n):
                if stronger[m][b]:
                    stronger[a][b] = True         #@ new

    certain = 0
    for p in range(n):
        below = sum(stronger[p])                  #@ count
        above = sum(row[p] for row in stronger)   #@ count
        if below + above == n - 1:                #@ count
            certain += 1                          #@ sure
    return certain                                #@ end
`,
        js: `
function certainPlaces(n, games) {
  const stronger = Array.from({ length: n }, () => Array(n).fill(false));   //@ begin
  for (const [winner, loser] of games) stronger[winner][loser] = true;   //@ begin

  for (let m = 0; m < n; m++) {                   //@ middle
    for (let a = 0; a < n; a++) {
      if (!stronger[a][m]) continue;
      for (let b = 0; b < n; b++) {
        if (stronger[m][b]) stronger[a][b] = true;   //@ middle new
      }
    }
  }

  let certain = 0;
  for (let p = 0; p < n; p++) {
    let known = 0;
    for (let other = 0; other < n; other++) {
      if (stronger[p][other] || stronger[other][p]) known++;   //@ count
    }
    if (known === n - 1) certain++;               //@ count sure
  }
  return certain;                                 //@ end
}
`,
        java: `
class Solution {
  static int certainPlaces(int n, int[][] games) {
    boolean[][] stronger = new boolean[n][n];     //@ begin
    for (int[] game : games) stronger[game[0]][game[1]] = true;   //@ begin

    for (int m = 0; m < n; m++) {                 //@ middle
      for (int a = 0; a < n; a++) {
        if (!stronger[a][m]) continue;
        for (int b = 0; b < n; b++) {
          if (stronger[m][b]) stronger[a][b] = true;   //@ middle new
        }
      }
    }

    int certain = 0;
    for (int p = 0; p < n; p++) {
      int known = 0;
      for (int other = 0; other < n; other++) {
        if (stronger[p][other] || stronger[other][p]) known++;   //@ count
      }
      if (known == n - 1) certain++;              //@ count sure
    }
    return certain;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int certainPlaces(int n, const vector<vector<int>>& games) {
  vector<vector<char>> stronger(n, vector<char>(n, 0));   //@ begin
  for (const auto& game : games) stronger[game[0]][game[1]] = 1;   //@ begin

  for (int m = 0; m < n; m++) {                   //@ middle
    for (int a = 0; a < n; a++) {
      if (!stronger[a][m]) continue;
      for (int b = 0; b < n; b++) {
        if (stronger[m][b]) stronger[a][b] = 1;   //@ middle new
      }
    }
  }

  int certain = 0;
  for (int p = 0; p < n; p++) {
    int known = 0;
    for (int other = 0; other < n; other++) {
      if (stronger[p][other] || stronger[other][p]) known++;   //@ count
    }
    if (known == n - 1) certain++;                //@ count sure
  }
  return certain;                                 //@ end
}
`,
      },
    },
    {
      id: 'two-searches-each',
      name: 'Two searches from every player',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'm is the number of bouts. Both searches together look at each player and each bout at most twice.',
      idea: [
        'Start at a player and follow the arrows from winner to loser. Everybody you reach is weaker. Follow them backwards, and you reach everybody who is stronger.',
        'If the two groups together hold all the others, the place is certain: it is the number of stronger ones plus 1. Do this for each player.',
      ],
      right: 'A chain of bouts from `a` to `b` proves that `a` is stronger. Without a chain in either direction nothing is proven, and there are rankings with both orders. So the place is certain exactly if a chain leads to or from everybody else.',
      use: 'When there are few bouts, or when you want to ask about a single player.',
      views: { map: { type: 'graph', label: 'blue: stronger, green: weaker than orange', directed: true } },
      *steps({ n, games }) {
        const next = nextOf(n, games), back = nextOf(n, turned(games)), sure = []
        for (let p = 0; p < n; p++) {
          const below = reach(next, p), above = reach(back, p), rest = upTo(n).filter((q) => q !== p && !below.includes(q) && !above.includes(q))
          const draw = (at, say, tone, paths) => ({ at, say, vars: { player: p, certain: sure.length }, map: map(n, games, { tone, paths }) })
          const down = games.filter(([a]) => a === p || below.includes(a)), up = games.filter(([, b]) => b === p || above.includes(b))
          if (!rest.length) sure.push(p)
          yield draw(rest.length ? 'search' : ['search', 'sure'], `Player ${p}: ${below.length ? `weaker ${below.length === 1 ? 'is' : 'are'} ${list(below)}` : 'nobody is known to be weaker'}, ${above.length ? `stronger ${above.length === 1 ? 'is' : 'are'} ${list(above)}` : 'nobody is known to be stronger'}. ${rest.length ? `Nothing is known about ${list(rest)}.` : `These are all others, so place ${above.length + 1} is certain.`}`, { now: [p], good: below, pair: above, bad: rest }, { good: down, pair: up })
        }
        yield { at: 'end', say: `All players are checked. ${sure.length} of ${n} places are certain.`, vars: { certain: sure.length }, map: map(n, games, { tone: { good: sure } }) }
        return sure.length
      },
      code: {
        python: `
def certain_places(n, games):
    losers = [[] for _ in range(n)]
    winners = [[] for _ in range(n)]
    for winner, loser in games:
        losers[winner].append(loser)
        winners[loser].append(winner)

    def reached(near, start):
        seen = [False] * n
        seen[start] = True
        waiting, count = [start], 0
        while waiting:
            for other in near[waiting.pop()]:
                if not seen[other]:
                    seen[other] = True
                    count += 1
                    waiting.append(other)
        return count

    certain = 0
    for p in range(n):
        known = reached(losers, p) + reached(winners, p)   #@ search
        if known == n - 1:                        #@ search
            certain += 1                          #@ sure
    return certain                                #@ end
`,
        js: `
function certainPlaces(n, games) {
  const losers = Array.from({ length: n }, () => []);
  const winners = Array.from({ length: n }, () => []);
  for (const [winner, loser] of games) {
    losers[winner].push(loser);
    winners[loser].push(winner);
  }

  function reached(near, start) {
    const seen = Array(n).fill(false), waiting = [start];
    seen[start] = true;
    let count = 0;
    while (waiting.length > 0) {
      for (const other of near[waiting.pop()]) {
        if (seen[other]) continue;
        seen[other] = true;
        count++;
        waiting.push(other);
      }
    }
    return count;
  }

  let certain = 0;
  for (let p = 0; p < n; p++) {
    const known = reached(losers, p) + reached(winners, p);   //@ search
    if (known === n - 1) certain++;                           //@ search sure
  }
  return certain;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int reached(List<List<Integer>> near, int start) {
    boolean[] seen = new boolean[near.size()];
    seen[start] = true;
    Deque<Integer> waiting = new ArrayDeque<>();
    waiting.push(start);
    int count = 0;
    while (!waiting.isEmpty()) {
      for (int other : near.get(waiting.pop())) {
        if (seen[other]) continue;
        seen[other] = true;
        count++;
        waiting.push(other);
      }
    }
    return count;
  }

  static int certainPlaces(int n, int[][] games) {
    List<List<Integer>> losers = new ArrayList<>(), winners = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      losers.add(new ArrayList<>());
      winners.add(new ArrayList<>());
    }
    for (int[] game : games) {
      losers.get(game[0]).add(game[1]);
      winners.get(game[1]).add(game[0]);
    }

    int certain = 0;
    for (int p = 0; p < n; p++) {
      int known = reached(losers, p) + reached(winners, p);   //@ search
      if (known == n - 1) certain++;                          //@ search sure
    }
    return certain;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int reached(const vector<vector<int>>& near, int start) {
  vector<bool> seen(near.size(), false);
  seen[start] = true;
  vector<int> waiting = {start};
  int count = 0;
  while (!waiting.empty()) {
    int at = waiting.back();
    waiting.pop_back();
    for (int other : near[at]) {
      if (seen[other]) continue;
      seen[other] = true;
      count++;
      waiting.push_back(other);
    }
  }
  return count;
}

int certainPlaces(int n, const vector<vector<int>>& games) {
  vector<vector<int>> losers(n), winners(n);
  for (const auto& game : games) {
    losers[game[0]].push_back(game[1]);
    winners[game[1]].push_back(game[0]);
  }

  int certain = 0;
  for (int p = 0; p < n; p++) {
    int known = reached(losers, p) + reached(winners, p);   //@ search
    if (known == n - 1) certain++;                          //@ search sure
  }
  return certain;                                 //@ end
}
`,
      },
    },
    {
      id: 'strike-off-from-both-ends',
      name: 'Strike off from the top, then from the bottom',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each player is struck off once and each bout crossed out once, in both of the two rounds.',
      idea: [
        'Put everybody who is not beaten by anyone into a queue. Take one out, strike this player off with all bouts, and add those who are now unbeaten. This goes on until all are gone.',
        'If the queue is empty at the moment somebody is taken out, this was the only unbeaten player. Then all who are still there are weaker, through one bout or a chain of them. So you know how many are certainly weaker, without any search.',
        'Do the same from the other end: strike off those who beat nobody. That gives the number of players who are certainly stronger. If both numbers make `n - 1` together, the place is certain.',
      ],
      right: 'Go upwards from any player who is still there, from loser to winner. This ends at an unbeaten one, and there is only one of them, so all others are weaker. On the other hand, a player with a certain place never shares the queue with somebody else, because no chain joins two unbeaten players. So every certain place is found in both rounds, with the exact numbers.',
      use: 'For many players and bouts. The same idea tells whether a list of tasks has only one possible order.',
      views: { map: { type: 'graph', label: 'orange: taken, blue: in the queue', directed: true }, table: { type: 'grid', label: 'how many are surely weaker, surely stronger' } },
      *steps({ n, games }) {
        const rows = [Array(n).fill(''), Array(n).fill('')]
        const draw = (at, say, vars, spots, cells = {}) => ({ at, say, vars, map: map(n, games, { tone: spots }), table: { rows, top: upTo(n), left: ['weaker', 'stronger'], tone: cells } })
        for (const [side, list0] of [games, turned(games)].entries()) {
          const next = nextOf(n, list0), open = Array(n).fill(0), out = []
          for (const [, b] of list0) open[b]++
          const queue = upTo(n).filter((i) => !open[i])
          yield draw('start', side ? `Now from the bottom. ${list(queue)} ${queue.length === 1 ? 'has' : 'have'} beaten nobody.` : `From the top. Nobody has beaten ${list(queue)}, so ${queue.length === 1 ? 'this player waits' : 'these players wait'} in the queue.`, { left: n }, { pair: [...queue] })
          while (queue.length) {
            const p = queue.shift(), alone = !queue.length
            out.push(p)
            const left = n - out.length, others = [...queue]
            if (alone) rows[side][p] = left
            for (const q of next[p]) if (--open[q] === 0) queue.push(q)
            yield draw(alone ? ['strike', 'alone'] : 'strike', alone ? (left ? `Strike off ${p}. No other was waiting, so all ${left === 1 ? '' : `${left} `}who are left are ${side ? 'stronger' : 'weaker'}.`.replace('all who are left are', 'the one who is left is') : `Strike off ${p}, the last one. Nobody is ${side ? 'stronger' : 'weaker'}: 0.`) : `Strike off ${p}. But ${list(others)} ${others.length === 1 ? 'was' : 'were'} waiting too, so ${p} cannot be compared with everybody who is left.`, { left }, { gone: out.filter((x) => x !== p), now: [p], pair: [...queue] }, alone ? { now: [[side, p]] } : { bad: [[side, p]] })
          }
        }
        const sure = upTo(n).filter((p) => rows[0][p] !== '' && rows[1][p] !== '' && rows[0][p] + rows[1][p] === n - 1)
        yield draw('end', `Certain is who has two numbers that make ${n - 1} together. ${sure.length ? `That holds for ${list(sure)}` : 'That holds for nobody'}, so the answer is ${sure.length}.`, {}, { good: sure }, { good: sure.flatMap((p) => [[0, p], [1, p]]) })
        return sure.length
      },
      code: {
        python: `
from collections import deque

def certain_places(n, games):
    def strike_off(pairs):
        after = [[] for _ in range(n)]
        above = [0] * n
        for first, second in pairs:
            after[first].append(second)
            above[second] += 1

        sure = [-n] * n
        waiting = deque(p for p in range(n) if above[p] == 0)   #@ start
        left = n
        while waiting:
            p = waiting.popleft()                 #@ strike
            left -= 1                             #@ strike
            if not waiting:                       #@ alone
                sure[p] = left                    #@ alone
            for other in after[p]:
                above[other] -= 1
                if above[other] == 0:
                    waiting.append(other)
        return sure

    weaker = strike_off(games)
    stronger = strike_off((loser, winner) for winner, loser in games)
    return sum(a + b == n - 1 for a, b in zip(weaker, stronger))   #@ end
`,
        js: `
function certainPlaces(n, games) {
  const weaker = strikeOff(n, games);
  const stronger = strikeOff(n, games.map(([winner, loser]) => [loser, winner]));
  let certain = 0;
  for (let p = 0; p < n; p++) if (weaker[p] + stronger[p] === n - 1) certain++;   //@ end
  return certain;                                 //@ end
}

function strikeOff(n, pairs) {
  const after = Array.from({ length: n }, () => []), above = Array(n).fill(0);
  for (const [first, second] of pairs) {
    after[first].push(second);
    above[second]++;
  }

  const sure = Array(n).fill(-n), waiting = [];
  for (let p = 0; p < n; p++) if (above[p] === 0) waiting.push(p);   //@ start
  for (let taken = 0; taken < waiting.length; taken++) {
    const p = waiting[taken];                     //@ strike
    const left = n - taken - 1;                   //@ strike
    if (taken === waiting.length - 1) sure[p] = left;   //@ alone
    for (const other of after[p]) {
      if (--above[other] === 0) waiting.push(other);
    }
  }
  return sure;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] strikeOff(int n, int[][] pairs, int first) {
    List<List<Integer>> after = new ArrayList<>();
    for (int i = 0; i < n; i++) after.add(new ArrayList<>());
    int[] above = new int[n];
    for (int[] pair : pairs) {
      after.get(pair[first]).add(pair[1 - first]);
      above[pair[1 - first]]++;
    }

    int[] sure = new int[n];
    Arrays.fill(sure, -n);
    Deque<Integer> waiting = new ArrayDeque<>();
    for (int p = 0; p < n; p++) if (above[p] == 0) waiting.add(p);   //@ start
    int left = n;
    while (!waiting.isEmpty()) {
      int p = waiting.poll();                     //@ strike
      left--;                                     //@ strike
      if (waiting.isEmpty()) sure[p] = left;      //@ alone
      for (int other : after.get(p)) {
        if (--above[other] == 0) waiting.add(other);
      }
    }
    return sure;
  }

  static int certainPlaces(int n, int[][] games) {
    int[] weaker = strikeOff(n, games, 0), stronger = strikeOff(n, games, 1);
    int certain = 0;
    for (int p = 0; p < n; p++) if (weaker[p] + stronger[p] == n - 1) certain++;   //@ end
    return certain;                               //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<int> strikeOff(int n, const vector<vector<int>>& pairs, int first) {
  vector<vector<int>> after(n);
  vector<int> above(n, 0);
  for (const auto& pair : pairs) {
    after[pair[first]].push_back(pair[1 - first]);
    above[pair[1 - first]]++;
  }

  vector<int> sure(n, -n);
  queue<int> waiting;
  for (int p = 0; p < n; p++) if (above[p] == 0) waiting.push(p);   //@ start
  int left = n;
  while (!waiting.empty()) {
    int p = waiting.front();                      //@ strike
    waiting.pop();
    left--;                                       //@ strike
    if (waiting.empty()) sure[p] = left;          //@ alone
    for (int other : after[p]) {
      if (--above[other] == 0) waiting.push(other);
    }
  }
  return sure;
}

int certainPlaces(int n, const vector<vector<int>>& games) {
  vector<int> weaker = strikeOff(n, games, 0), stronger = strikeOff(n, games, 1);
  int certain = 0;
  for (int p = 0; p < n; p++) if (weaker[p] + stronger[p] == n - 1) certain++;   //@ end
  return certain;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts only opponents from real bouts',
      js: `
function certainPlaces(n, games) {
  const met = Array.from({ length: n }, () => new Set());
  for (const [a, b] of games) { met[a].add(b); met[b].add(a); }
  return met.filter((s) => s.size === n - 1).length;
}
`,
    },
    {
      name: 'Counts everybody who was alone in the queue twice',
      js: `
function certainPlaces(n, games) {
  const alone = (pairs) => {
    const open = Array(n).fill(0), next = Array.from({ length: n }, () => []), queue = [], hit = new Set();
    for (const [a, b] of pairs) { next[a].push(b); open[b]++; }
    for (let i = 0; i < n; i++) if (!open[i]) queue.push(i);
    for (let i = 0; i < queue.length; i++) { if (i === queue.length - 1) hit.add(queue[i]); for (const q of next[queue[i]]) if (--open[q] === 0) queue.push(q); }
    return hit;
  };
  const top = alone(games), low = alone(games.map(([a, b]) => [b, a]));
  return [...top].filter((p) => low.has(p)).length;
}
`,
    },
    {
      name: 'Counts a player again for every chain',
      js: `
function certainPlaces(n, games) {
  const next = Array.from({ length: n }, () => []), back = Array.from({ length: n }, () => []);
  for (const [a, b] of games) { next[a].push(b); back[b].push(a); }
  const memo = [new Map(), new Map()];
  const count = (side, p) => {
    if (!memo[side].has(p)) memo[side].set(p, (side ? back : next)[p].reduce((s, q) => s + 1 + count(side, q), 0));
    return memo[side].get(p);
  };
  let sure = 0;
  for (let p = 0; p < n; p++) if (count(0, p) + count(1, p) === n - 1) sure++;
  return sure;
}
`,
    },
    {
      name: 'Takes only the very best and the very last',
      js: `
function certainPlaces(n, games) {
  const reach = (pairs, start) => {
    const next = Array.from({ length: n }, () => []), seen = new Set([start]), list = [start];
    for (const [a, b] of pairs) next[a].push(b);
    for (const p of list) for (const q of next[p]) if (!seen.has(q)) { seen.add(q); list.push(q); }
    return list.length - 1;
  };
  const won = new Set(games.map((g) => g[0])), lost = new Set(games.map((g) => g[1])), turned = games.map(([a, b]) => [b, a]);
  let sure = 0;
  for (let p = 0; p < n; p++) if ((!lost.has(p) && reach(games, p) === n - 1) || (!won.has(p) && reach(turned, p) === n - 1)) sure++;
  return sure;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting only the bouts that took place', text: 'Two players need not have met. If a beat b and b beat c, a is stronger than c. You have to follow whole chains of bouts, not single ones.', wrong: 'Counts only opponents from real bouts', shows: { n: 3, games: [[0, 1], [1, 2]] } },
    { title: 'Counting the same player twice', text: 'There can be several chains to the same player, and two players can have met more than once. Mark who has been counted, or the sum comes out too large.', wrong: 'Counts a player again for every chain', shows: { n: 3, games: [[2, 1], [1, 0], [2, 0]] } },
    { title: 'Being alone is not enough', text: 'Somebody who is struck off alone is stronger than all who are left. But no chain needs to lead there from those who were struck off before. Only the two numbers together tell that.', wrong: 'Counts everybody who was alone in the queue twice', shows: { n: 4, games: [[1, 2], [2, 3]] } },
    { title: 'Looking only at both ends', text: 'A place in the middle can be certain as well. It needs a chain down to everybody below and a chain up to everybody above.', wrong: 'Takes only the very best and the very last', shows: { n: 3, games: [[0, 1], [1, 2]] } },
  ],
  questions: [
    { q: 'How do I find the place itself?', a: 'It is the number of stronger players plus 1. If the place is not certain, it lies between that number and `n` minus the number of weaker players.' },
    { q: 'When is the whole ranking certain?', a: 'When there is a chain of bouts through all players, from the best to the last. Then the queue never holds more than one player. At least n - 1 bouts are needed for that.' },
    { q: 'What if results contradict each other?', a: 'Then there is a circle, such as a beats b, b beats c and c beats a. When you strike off players, the queue runs empty before all are gone. That is the usual way to notice it.' },
    { q: 'Which bout should be held next?', a: 'One between two players who are not joined by a chain yet, since any other bout tells nothing new. Good are two players from the middle of two chains: the result then also settles many other pairs.' },
  ],
  related: ['who-can-reach-whom', 'shortest-path-in-arrows-without-circles'],
}
