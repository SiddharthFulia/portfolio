const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const TABLE = { type: 'grid', label: 'Mara sits left, Jon sits right' }
const table = (rows, tone = {}) => ({ rows, left: rows.map((_, i) => `${i + 1}`), tone })
// n coins in a given number of rows, cut at places by chance
function cut(r, n, rows, coin) {
  const at = [0, ...r.shuffle(upTo(n - 1)).slice(0, rows - 1).map((x) => x + 1).sort((a, b) => a - b), n]
  return at.slice(1).map((to, i) => upTo(to - at[i]).map(coin))
}
// What Mara gets from a position, for the picture of the search
function searcher(rows) {
  const known = new Map()
  const rest = (start, end, mara) => {
    const key = `${start}|${end}`
    if (known.has(key)) return known.get(key)
    let best = -1
    for (const [i, value] of moves(start, end, mara)) if (i >= 0 && (best < 0 || (mara ? value > best : value < best))) best = value
    known.set(key, Math.max(best, 0))
    return known.get(key)
  }
  const plus = (list, i, d) => list.map((x, k) => (k === i ? x + d : x))
  const moves = (start, end, mara) => upTo(rows.length).filter((i) => start[i] < end[i]).map((i) => [i, mara ? rows[i][start[i]] + rest(plus(start, i, 1), end, false) : rest(start, plus(end, i, -1), true)])
  return { moves, plus }
}

export default {
  rank: 23020,
  title: 'Left end for one, right end for the other',
  also: ['top and bottom card game', 'each player has one end of every pile', 'game on several rows of coins', 'middle cards of odd piles'],
  level: 'medium',
  sections: ['greedy', 'sorting'],
  parts: { games: 'minimax' },
  tags: ['game theory', 'greedy', 'sorting', 'memoization'],
  topics: ['sorting'],
  about: 'Two people sit at opposite sides of a table with rows of coins between them. Each can only take the coin nearest to them. Who gets how much?',

  task: [
    'Mara and Jon sit at opposite sides of a table, Mara on the left and Jon on the right. Between them lie some `rows` of coins. Each row is a list with the worth of its coins from left to right.',
    'They take turns, and Mara begins. In a turn you choose a row that still has coins and take **one** coin from it: Mara always the one at its left end, Jon always the one at its right end. They go on until the table is empty.',
    'Everybody sees all coins. Each of them wants to have as much as possible in the end, and both play as well as they can. Return two numbers: what Mara’s coins are worth together, and what Jon’s are worth.',
  ],
  call: {
    name: 'coinsOfBoth',
    takes: { rows: { type: 'int[][]', label: 'Coins in each row', min: 1, max: 1000000, least: 1, upTo: 1000, most: 4 } },
    gives: 'long[]',
    valid: ({ rows }) => (rows.some((row) => !row.length) ? 'Each row needs at least one coin.' : sum(rows.map((row) => row.length)) > 100000 ? 'At most 100,000 coins in all rows together.' : undefined),
  },
  examples: [
    { in: { rows: [[4], [5, 2], [3, 9, 6]] }, out: [17, 12], why: 'Mara first takes the 3, the smallest coin she can reach. It opens the way to the 9, and Jon cannot keep her from it. In the end she has 3, 9 and 5.' },
    { in: { rows: [[2, 3, 8, 7]] }, out: [5, 15], why: 'With a single row there is nothing to decide. Mara takes 2 and 3, Jon takes 7 and 8.' },
    { in: { rows: [[6], [8], [1]] }, out: [9, 6], why: 'Each row is one coin, and both can reach it. Mara takes the 8, Jon the 6, and the 1 is left for Mara.' },
  ],
  limits: [
    { is: '1 to 1,000 rows', so: 'A position is what is left in all rows at once. Already 20 rows of single coins can be left in a million ways.' },
    { is: 'Up to 100,000 coins in all rows together', met: ({ rows }) => sum(rows.map((row) => row.length)) === 100000, so: 'Every coin may be looked at a few times, but there is no time to try orders.' },
    { is: 'A coin is worth 1 to 1,000,000', so: 'One of them can end up with 50 billion. That needs 64 bits.' },
  ],
  hints: [
    'Take a single row with six coins. Who gets which coins? Does it change if there are other rows beside it?',
    'Suppose Jon wants a coin from Mara’s half of a row with six coins. How can she keep him from it?',
    'Only the middle coins of rows with an odd number are open. Who gets such a coin, and which of them would you go for first?',
  ],
  asks: {
    views: { rows: TABLE },
    *steps({ rows }) {
      yield { say: 'Three rows of coins. Mara sits on the left, Jon on the right.', rows: table(rows) }
      yield { say: 'Mara can take the coin at the left end of any row: 4, 5 or 3.', rows: table(rows, { good: [[0, 0], [1, 0], [2, 0]] }) }
      yield { say: 'Jon can take the one at the right end: 4, 2 or 6. A single coin can be reached by both.', rows: table(rows, { pair: [[0, 0], [1, 1], [2, 2]] }) }
      yield { say: 'The 9 is out of reach for both. It is open for Mara once the 3 is gone, and for Jon once the 6 is gone.', rows: table(rows, { bad: [[2, 1]] }) }
      yield { say: 'If both play as well as they can, Mara gets 17 and Jon 12. Return both numbers.', rows: table(rows, { good: [[1, 0], [2, 0], [2, 1]], pair: [[0, 0], [1, 1], [2, 2]] }) }
    },
  },
  hidden: [
    { name: 'One coin', in: { rows: [[7]] }, breaks: 'Forgetting that the middle coin of a row belongs to somebody. Mara begins and takes it.' },
    { name: 'The large coin lies behind a small one', in: { rows: [[1, 9, 7], [5, 4]] }, breaks: 'Always taking the coin that is worth most at the moment. Mara would take the 5 first, Jon the 7, and then the 9 is his.', catches: ['Takes the larger coin each time'] },
    { name: 'Two odd rows', in: { rows: [[2, 6, 3], [4, 8, 1]] }, breaks: 'Giving all middle coins to Mara because she begins. After her first move it is Jon who can start the other row.', catches: ['Gives every middle coin to Mara'] },
    { name: 'The larger middle comes last', in: { rows: [[2, 3, 1], [4, 8, 2]] }, breaks: 'Dealing the middle coins in the order of the rows. Mara goes for the 8 first and not for the 3.', catches: ['Deals the middle coins row by row', 'Gives the small middle coins first'] },
    { name: 'Only even rows', in: { rows: [[3, 1, 9, 9], [2, 8]] }, breaks: 'Looking for a middle coin in a row with an even number. There is none, so nothing is open here.', catches: ['Finds a middle in even rows too'] },
    { name: 'Single coins only', in: { rows: [[3], [9], [5], [7]] }, breaks: 'Dealing them as they lie there. All coins are open from the start, and both take the largest one each time.', catches: ['Deals the middle coins row by row', 'Gives every middle coin to Mara'] },
    { name: 'Jon gets more', in: { rows: [[1, 1, 2, 8, 9]] }, breaks: 'Expecting that the one who begins cannot get less. In a single row the places are fixed.' },
    { name: 'Equal middles', in: { rows: [[4, 6, 1], [6], [2, 6, 5]] }, breaks: 'Dealing three equal middle coins to one person. It does not matter which comes first, but they still take turns.', catches: ['Gives every middle coin to Mara'] },
    { name: 'Fourteen coins', size: 14, make: (r, n) => ({ rows: cut(r, n, Math.min(4, n), () => r.int(1, 99)) }), breaks: 'A rule that only holds for two or three short rows. This one is still small enough to be played through in full.' },
    { name: 'A thousand single coins', size: 1000, make: (r, n) => ({ rows: upTo(n).map(() => [r.int(1, 1000000)]) }), breaks: 'Searching through the positions. The number of positions has 302 digits.', catches: ['search-all-games', 'Deals the middle coins row by row'] },
    { name: 'Two very long rows', size: 100000, make: (r, n) => ({ rows: [n >> 1, n - (n >> 1)].map((k) => upTo(k).map((i) => (i < k >> 1 ? 1 : 1000000))) }), want: () => [50000, 50000000000], breaks: 'Sums kept in 32 bits. Jon’s half alone is worth 50 billion.', catches: ['search-all-games'] },
    { name: 'Most coins, by chance', size: 100000, make: (r, n) => ({ rows: cut(r, n, Math.min(1000, n), () => r.int(1, 1000000)) }), breaks: 'Playing the game out with a look at all rows for each move, or a small slip in one of the thousand rows.', catches: ['search-all-games', 'Takes the larger coin each time', 'Finds a middle in even rows too'] },
  ],
  random: (r, n = r.int(1, 7)) => ({ rows: cut(r, n, r.int(1, Math.min(n, n > 7 ? 1000 : 3)), () => r.int(1, n > 7 ? 1000000 : 9)) }),
  worst: (n) => ({ rows: upTo(Math.min(n, 1000)).map((i) => upTo(Math.floor(n / Math.min(n, 1000))).map((k) => ((i * 37 + k * 11) % 90) + 1)) }),

  approaches: [
    {
      id: 'search-all-games',
      name: 'Try every move and remember positions',
      time: 'O(r · 2ⁿ)', space: 'O(2ⁿ)', growth: false,
      cost: 'With n coins in r rows there can be up to 2ⁿ positions, and in each of them up to r moves are tried. That is fine for 15 coins. With 100 single coins it would never end.',
      idea: [
        'Ask for each position: how much does Mara still get from here on? If it is her turn, she tries every row, adds the coin she takes to what comes after it, and keeps the largest result.',
        'If it is Jon’s turn, he tries every row as well. What goes to Mara is lost to him, so he keeps the move that leaves her the least.',
        'Different orders often lead to the same position. So write down each result once, under the coins that are left.',
      ],
      right: 'All coins are taken in the end, so what Jon gets is everything minus what Mara gets. Each of them therefore looks at the same number, one wants it large, the other one small. The search tries all moves of both, from the empty table upwards, and nobody can do better than the best of all their moves.',
      use: 'To check an idea on small tables. It needs no insight, only the rules.',
      views: { rows: TABLE, gets: { type: 'grid', look: 'table', label: 'what Mara gets after each first move' } },
      *steps({ rows }) {
        const { moves, plus } = searcher(rows), all = sum(rows.flat()), results = rows.map(() => '')
        let start = rows.map(() => 0), end = rows.map((row) => row.length), mara = true, got = 0, had = 0
        const gone = () => rows.flatMap((row, i) => row.flatMap((_, k) => (k < start[i] || k >= end[i] ? [[i, k]] : [])))
        const gets = (tone = {}) => ({ rows: [[...results]], top: rows.map((_, i) => `row ${i + 1}`), tone })
        yield { at: 'begin', say: `${all === rows[0][0] ? 'One coin lies' : `${rows.flat().length} coins lie`} on the table, worth ${all} together. What Mara does not get goes to Jon.`, vars: { all }, rows: table(rows), gets: gets() }
        const tries = moves(start, end, true)
        const taken = { good: [], pair: [] }
        let best = -1
        for (const [i, value] of tries) {
          const better = value > best
          if (better) best = value
          results[i] = value
          yield { at: ['mara', ...(better ? ['best'] : [])], say: `If Mara begins with the ${rows[i][0]} from row ${i + 1} and both go on as well as they can, she has ${value} in the end.${better ? '' : ' That is not better.'}`, vars: { all, best }, rows: table(rows, { now: [[i, 0]] }), gets: gets({ now: [[0, i]] }) }
        }
        const chosen = tries.findIndex(([, value]) => value === best)
        yield { at: [], say: `The best first move is row ${chosen + 1}. This is how such a game goes on:`, vars: { all, best }, rows: table(rows, { good: [[chosen, 0]] }), gets: gets({ good: [[0, chosen]] }) }
        for (let turn = 0; rows.some((_, i) => start[i] < end[i]); turn++) {
          const list = moves(start, end, mara), want = list.map(([, v]) => v).reduce((a, b) => (mara ? Math.max(a, b) : Math.min(a, b))), [i] = list.find(([, v]) => v === want)
          const before = gone(), k = mara ? start[i] : end[i] - 1
          taken[mara ? 'good' : 'pair'].push([i, k])
          if (mara) { start = plus(start, i, 1); got += rows[i][k] } else { end = plus(end, i, -1); had += rows[i][k] }
          yield { at: [mara ? 'mara' : 'jon'], say: `${mara ? 'Mara' : 'Jon'} takes the ${rows[i][k]} from row ${i + 1} and has ${mara ? got : had} now.${list.length === 1 && turn ? ' There was no choice.' : ''}`, vars: { all }, rows: table(rows, { gone: before, [mara ? 'good' : 'pair']: [[i, k]] }) }
          mara = !mara
        }
        yield { at: 'end', say: `Mara gets ${best}, and the rest is Jon’s: ${all} − ${best} = ${all - best}.`, vars: { all }, rows: table(rows, { good: taken.good, pair: taken.pair }), gets: gets({ good: [[0, chosen]] }) }
        return [best, all - best]
      },
      code: {
        python: `
def coins_of_both(rows):
    start = [0] * len(rows)                          #@ begin
    end = [len(row) for row in rows]                 #@ begin
    known = {}

    def rest(maras_turn):
        key = (tuple(start), tuple(end))
        if key in known:
            return known[key]
        best = -1
        for i in range(len(rows)):
            if start[i] == end[i]:
                continue
            if maras_turn:
                start[i] += 1                        #@ mara
                value = rows[i][start[i] - 1] + rest(False)   #@ mara
                start[i] -= 1                        #@ mara
            else:
                end[i] -= 1                          #@ jon
                value = rest(True)                   #@ jon
                end[i] += 1                          #@ jon
            if best < 0 or (value > best if maras_turn else value < best):
                best = value                         #@ best
        known[key] = max(best, 0)
        return known[key]

    all_coins = sum(sum(row) for row in rows)        #@ begin
    mara = rest(True)                                #@ end
    return [mara, all_coins - mara]                  #@ end
`,
        js: `
function coinsOfBoth(rows) {
  const start = rows.map(() => 0);                   //@ begin
  const end = rows.map((row) => row.length);         //@ begin
  const known = new Map();

  function rest(marasTurn) {
    const key = start + '|' + end;
    if (known.has(key)) return known.get(key);
    let best = -1;
    for (let i = 0; i < rows.length; i++) {
      if (start[i] === end[i]) continue;
      let value;
      if (marasTurn) {
        start[i]++;                                  //@ mara
        value = rows[i][start[i] - 1] + rest(false);   //@ mara
        start[i]--;                                  //@ mara
      } else {
        end[i]--;                                    //@ jon
        value = rest(true);                          //@ jon
        end[i]++;                                    //@ jon
      }
      if (best < 0 || (marasTurn ? value > best : value < best)) {
        best = value;                                //@ best
      }
    }
    known.set(key, Math.max(best, 0));
    return known.get(key);
  }

  let all = 0;                                       //@ begin
  for (const row of rows) for (const coin of row) all += coin;   //@ begin
  const mara = rest(true);                           //@ end
  return [mara, all - mara];                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] rows;
  static int[] start, end;
  static Map<String, Long> known;

  static long rest(boolean marasTurn) {
    String key = Arrays.toString(start) + Arrays.toString(end);
    if (known.containsKey(key)) return known.get(key);
    long best = -1;
    for (int i = 0; i < rows.length; i++) {
      if (start[i] == end[i]) continue;
      long value;
      if (marasTurn) {
        start[i]++;                                  //@ mara
        value = rows[i][start[i] - 1] + rest(false);   //@ mara
        start[i]--;                                  //@ mara
      } else {
        end[i]--;                                    //@ jon
        value = rest(true);                          //@ jon
        end[i]++;                                    //@ jon
      }
      if (best < 0 || (marasTurn ? value > best : value < best)) {
        best = value;                                //@ best
      }
    }
    known.put(key, Math.max(best, 0));
    return known.get(key);
  }

  static long[] coinsOfBoth(int[][] table) {
    rows = table;
    start = new int[rows.length];                    //@ begin
    end = new int[rows.length];                      //@ begin
    known = new HashMap<>();
    long all = 0;                                    //@ begin
    for (int i = 0; i < rows.length; i++) {          //@ begin
      end[i] = rows[i].length;                       //@ begin
      for (int coin : rows[i]) all += coin;          //@ begin
    }
    long mara = rest(true);                          //@ end
    return new long[] {mara, all - mara};            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

struct Table {
  const vector<vector<int>>& rows;
  vector<int> start, end;
  map<pair<vector<int>, vector<int>>, long long> known;

  long long rest(bool marasTurn) {
    auto key = make_pair(start, end);
    auto it = known.find(key);
    if (it != known.end()) return it->second;
    long long best = -1;
    for (int i = 0; i < (int)rows.size(); i++) {
      if (start[i] == end[i]) continue;
      long long value;
      if (marasTurn) {
        start[i]++;                                  //@ mara
        value = rows[i][start[i] - 1] + rest(false);   //@ mara
        start[i]--;                                  //@ mara
      } else {
        end[i]--;                                    //@ jon
        value = rest(true);                          //@ jon
        end[i]++;                                    //@ jon
      }
      if (best < 0 || (marasTurn ? value > best : value < best)) {
        best = value;                                //@ best
      }
    }
    return known[key] = max(best, 0LL);
  }
};

vector<long long> coinsOfBoth(const vector<vector<int>>& rows) {
  Table table{rows, vector<int>(rows.size()), {}, {}};   //@ begin
  long long all = 0;                                 //@ begin
  for (const auto& row : rows) {                     //@ begin
    table.end.push_back(row.size());                 //@ begin
    for (int coin : row) all += coin;                //@ begin
  }
  long long mara = table.rest(true);                 //@ end
  return {mara, all - mara};                         //@ end
}
`,
      },
    },
    {
      id: 'halves-and-middles',
      name: 'Everybody keeps a half, deal the middles',
      time: 'O(n + r log r)', space: 'O(r)', growth: false,
      cost: 'Each of the n coins is added once. Only the middle coins are sorted, at most one from each of the r rows.',
      idea: [
        'In each row the left half is safe for Mara and the right half for Jon, whatever the other one tries. So these coins can be added up at once.',
        'What is left to play for are the middle coins of the rows with an odd number. Whoever is the first to take a coin from such a row gets its middle too.',
        'So the two take turns in starting odd rows, and each starts the one with the largest middle that is left. Sort the middle coins and deal them in turn, Mara first.',
      ],
      right: [
        'Look at one of the two, say Jon. Whenever Mara takes a coin from a row with an even number of coins, he answers in the same row. So she never gets past its middle. When she starts an odd row, the middle is hers, and he starts the odd row with the largest middle left. From then on such a row has an even number of coins, and the same answer protects it.',
        'So Jon can be sure of his halves and of the second, fourth, sixth largest middle. Mara can do the same and begins, so she is sure of her halves and of the first, third, fifth. These two promises together are all the coins on the table. So nobody can get more than that.',
      ],
      use: 'When one player can answer each move of the other one right where it was made. Then only the places without an answer are left to play for.',
      views: { rows: TABLE, middles: { type: 'row', label: 'middle coins', index: false } },
      *steps({ rows }) {
        let mara = 0, jon = 0
        const middles = [], good = [], pair = [], open = []
        const draw = (at, say, now = [], tone = {}) => ({ at, say, vars: { mara, jon }, rows: table(rows, { good: [...good], pair: [...pair], now: now.length ? now : [...open] }), middles: { cells: [...middles], tone } })
        yield draw('begin', 'Nobody has a coin yet. Look at each row by itself first.')
        for (const [i, row] of rows.entries()) {
          const half = row.length >> 1, mine = row.slice(0, half), his = row.slice(row.length - half), odd = row.length % 2 === 1
          mara += sum(mine); jon += sum(his)
          mine.forEach((_, k) => good.push([i, k]))
          his.forEach((_, k) => pair.push([i, row.length - half + k]))
          if (odd) { middles.push(row[half]); open.push([i, half]) }
          const halves = half ? `${spoken(mine)} ${half > 1 ? 'are' : 'is'} safe for Mara, ${spoken(his)} for Jon.` : 'a single coin has no halves.'
          yield draw(['halves', ...(odd ? ['middle'] : [])], `Row ${i + 1}: ${halves}${odd ? ` The ${row[half]} in the middle is still open.` : ''}`, odd ? [[i, half]] : [], odd ? { now: [middles.length - 1] } : {})
        }
        if (pair.length) { const [i, k] = pair.at(-1); yield draw([], `Why safe? If Jon takes the ${rows[i][k]} from row ${i + 1}, Mara can answer in the same row. So he never gets into her half, and she never into his.`) }
        middles.sort((a, b) => b - a)
        yield draw('sort', middles.length ? `Whoever starts a row with a middle coin gets that coin too. So both go for the largest one first: ${spoken(middles)}.` : 'No row has a middle coin, so there is nothing more to play for.')
        for (const [i, coin] of middles.entries()) {
          const at = open.findIndex(([a, k]) => rows[a][k] === coin), [cell] = open.splice(at, 1)
          if (i % 2) { jon += coin; pair.push(cell) } else { mara += coin; good.push(cell) }
          yield draw(i % 2 ? 'his' : 'hers', i % 2 ? `Jon is next and gets the ${coin}. That makes ${jon}.` : `${i ? 'Mara’s turn again: she' : 'Mara begins and'} gets the ${coin}. That makes ${mara}.`, [], { good: upTo(i + 1).filter((k) => k % 2 === 0), pair: upTo(i + 1).filter((k) => k % 2) })
        }
        yield draw('end', `Every coin belongs to somebody now. Return ${mara} for Mara and ${jon} for Jon.`, [], { good: upTo(middles.length).filter((k) => k % 2 === 0), pair: upTo(middles.length).filter((k) => k % 2) })
        return [mara, jon]
      },
      code: {
        python: `
def coins_of_both(rows):
    mara = jon = 0                                   #@ begin
    middles = []                                     #@ begin
    for row in rows:
        half = len(row) // 2                         #@ halves
        mara += sum(row[:half])                      #@ halves
        jon += sum(row[len(row) - half:])            #@ halves
        if len(row) % 2 == 1:
            middles.append(row[half])                #@ middle
    middles.sort(reverse=True)                       #@ sort
    for i, coin in enumerate(middles):
        if i % 2 == 0:                               #@ hers his
            mara += coin                             #@ hers
        else:
            jon += coin                              #@ his
    return [mara, jon]                               #@ end
`,
        js: `
function coinsOfBoth(rows) {
  let mara = 0, jon = 0;                             //@ begin
  const middles = [];                                //@ begin
  for (const row of rows) {
    const half = Math.floor(row.length / 2);         //@ halves
    for (let i = 0; i < half; i++) {                 //@ halves
      mara += row[i];                                //@ halves
      jon += row[row.length - 1 - i];                //@ halves
    }
    if (row.length % 2 === 1) middles.push(row[half]);   //@ middle
  }
  middles.sort((a, b) => b - a);                     //@ sort
  for (let i = 0; i < middles.length; i++) {
    if (i % 2 === 0) mara += middles[i];             //@ hers
    else jon += middles[i];                          //@ his
  }
  return [mara, jon];                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] coinsOfBoth(int[][] rows) {
    long mara = 0, jon = 0;                          //@ begin
    List<Integer> middles = new ArrayList<>();       //@ begin
    for (int[] row : rows) {
      int half = row.length / 2;                     //@ halves
      for (int i = 0; i < half; i++) {               //@ halves
        mara += row[i];                              //@ halves
        jon += row[row.length - 1 - i];              //@ halves
      }
      if (row.length % 2 == 1) middles.add(row[half]);   //@ middle
    }
    middles.sort(Collections.reverseOrder());        //@ sort
    for (int i = 0; i < middles.size(); i++) {
      if (i % 2 == 0) mara += middles.get(i);        //@ hers
      else jon += middles.get(i);                    //@ his
    }
    return new long[] {mara, jon};                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

vector<long long> coinsOfBoth(const vector<vector<int>>& rows) {
  long long mara = 0, jon = 0;                       //@ begin
  vector<int> middles;                               //@ begin
  for (const auto& row : rows) {
    int size = row.size(), half = size / 2;          //@ halves
    for (int i = 0; i < half; i++) {                 //@ halves
      mara += row[i];                                //@ halves
      jon += row[size - 1 - i];                      //@ halves
    }
    if (size % 2 == 1) middles.push_back(row[half]);   //@ middle
  }
  sort(middles.begin(), middles.end(), greater<int>());   //@ sort
  for (int i = 0; i < (int)middles.size(); i++) {
    if (i % 2 == 0) mara += middles[i];              //@ hers
    else jon += middles[i];                          //@ his
  }
  return {mara, jon};                                //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the larger coin each time',
      js: `
function coinsOfBoth(rows) {
  const left = rows.map(() => 0), right = rows.map((row) => row.length - 1), got = [0, 0];
  let coins = 0;
  for (const row of rows) coins += row.length;
  for (let turn = 0; turn < coins; turn++) {
    const jon = turn % 2;
    let best = -1, worth = 0;
    for (let i = 0; i < rows.length; i++) {
      if (left[i] > right[i]) continue;
      const coin = rows[i][jon ? right[i] : left[i]];
      if (coin > worth) { worth = coin; best = i; }
    }
    got[jon] += worth;
    if (jon) right[best]--; else left[best]++;
  }
  return got;
}
`,
    },
    {
      name: 'Gives every middle coin to Mara',
      js: `
function coinsOfBoth(rows) {
  let mara = 0, jon = 0;
  for (const row of rows) {
    const half = Math.ceil(row.length / 2);
    for (let i = 0; i < row.length; i++) {
      if (i < half) mara += row[i]; else jon += row[i];
    }
  }
  return [mara, jon];
}
`,
    },
    {
      name: 'Deals the middle coins row by row',
      js: `
function coinsOfBoth(rows) {
  const got = [0, 0];
  let turn = 0;
  for (const row of rows) {
    const half = row.length >> 1;
    for (let i = 0; i < half; i++) {
      got[0] += row[i];
      got[1] += row[row.length - 1 - i];
    }
    if (row.length % 2 === 1) got[turn++ % 2] += row[half];
  }
  return got;
}
`,
    },
    {
      name: 'Gives the small middle coins first',
      js: `
function coinsOfBoth(rows) {
  const got = [0, 0], middles = [];
  for (const row of rows) {
    const half = row.length >> 1;
    for (let i = 0; i < half; i++) {
      got[0] += row[i];
      got[1] += row[row.length - 1 - i];
    }
    if (row.length % 2 === 1) middles.push(row[half]);
  }
  middles.sort((a, b) => a - b);
  middles.forEach((coin, i) => { got[i % 2] += coin; });
  return got;
}
`,
    },
    {
      name: 'Finds a middle in even rows too',
      js: `
function coinsOfBoth(rows) {
  const got = [0, 0], middles = [];
  for (const row of rows) {
    const middle = row.length >> 1;
    for (let i = 0; i < middle; i++) got[0] += row[i];
    for (let i = middle + 1; i < row.length; i++) got[1] += row[i];
    middles.push(row[middle]);
  }
  middles.sort((a, b) => b - a);
  middles.forEach((coin, i) => { got[i % 2] += coin; });
  return got;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the largest coin in reach', text: 'The 5 looks better than the 3, but the 5 does not run away: it lies in Mara’s half, and Jon cannot get at it. The 3 opens the way to the 9, and for that one it matters who comes first.', wrong: 'Takes the larger coin each time', shows: { rows: [[5, 2], [3, 9, 6]] } },
    { title: 'All middles for the one who begins', text: 'In a single odd row Mara gets the middle coin. With two odd rows she can only start one of them. Jon uses his first move to start the other.', wrong: 'Gives every middle coin to Mara', shows: { rows: [[2, 6, 3], [4, 8, 1]] } },
    { title: 'Dealing the middles as they lie there', text: 'The rows have no order, everybody may choose any of them. The largest middle coin goes first, in whichever row it lies.', wrong: 'Deals the middle coins row by row', shows: { rows: [[2, 1, 3], [7]] } },
    { title: 'Searching with a memory', text: 'Remembering positions helps a lot with one row. With many rows the numbers of positions are multiplied, and the memory is full long before the game is over.' },
  ],
  questions: [
    { q: 'Why can Jon not run ahead in one row?', a: 'He can take several coins from the same row, but each time Mara answers from her side. Both come closer to the middle at the same speed, and there the row is empty.' },
    { q: 'Do they have to answer in the same row?', a: 'No. Sometimes another move is just as good, for example if the coin at risk is worth little. But nobody can get more than the promised sum, and answering in the same row is always enough to reach it.' },
    { q: 'Does it matter who begins?', a: 'Only for the middle coins. If all rows have an even number of coins, both get the same whether they begin or not.' },
    { q: 'What changes if both may take from both ends?', a: 'A lot. Then no half is safe any more, and even a single row needs a table over all its parts. With several rows it becomes a very hard question.' },
  ],
  related: ['take-from-either-end', 'one-pile-two-tastes', 'rows-of-coins-only-from-the-ends', 'copy-your-opponent'],
}
