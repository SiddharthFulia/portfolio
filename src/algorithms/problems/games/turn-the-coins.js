const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const heads = (coins) => upTo(coins.length).map((i) => i + 1).filter((i) => coins[i - 1] === 'H')
const totalOf = (coins) => heads(coins).reduce((x, i) => x ^ i, 0)
// The coins after a turn: place i to tail, place j the other way round, 0 for no second coin
const turned = (coins, i, j) => [...coins].map((c, k) => (k + 1 === i ? 'T' : k + 1 === j ? (c === 'H' ? 'T' : 'H') : c)).join('')
const told = ([i, j]) => (j ? `the coins ${i} and ${j}` : `only coin ${i}`)
const ROW = { type: 'grid', look: 'table', label: 'coins, and each head as a pile of stones' }
const at = (row, places) => places.filter((p) => p > 0).map((p) => [row, p - 1])
// The coins above, the piles below. Tones are given by place, counted from 1
const draw = (coins, tone = {}, piles = heads(coins)) => ({
  rows: [[...coins], [...coins].map((c, i) => (piles.includes(i + 1) ? i + 1 : ''))], top: upTo(coins.length).map((i) => `${i + 1}`), left: ['coin', 'pile'],
  tone: Object.fromEntries(Object.entries(tone).map(([t, places]) => [t, [...at(0, places), ...at(1, places.filter((p) => piles.includes(p)))]])),
})
const groupsOf = (n) => { const out = [1]; while (out[0] * 2 <= n) out.unshift(out[0] * 2); return out }
// Places as sums of 1, 2, 4, … below each other, and which of these occur an odd number of times
const split = (list, n, total, tone = {}) => { const groups = groupsOf(n), line = (x) => groups.map((g) => (x & g ? g : '')); return { rows: [...list.map(line), line(total)], top: groups.map(() => ''), left: [...list.map((i) => `place ${i}`), 'total'], tone: { kept: groups.map((_, c) => [list.length, c]), ...tone } } }

export default {
  rank: 23025,
  title: 'Turn the coins',
  known: ['Nim', 'Sprague-Grundy theorem'],
  also: ['turning turtles', 'mock turtles', 'coin turning game', 'nim in disguise', 'heads and tails game'],
  level: 'hard',
  sections: ['bits'],
  parts: { games: 'several-games-at-once' },
  tags: ['game theory', 'bit tricks'],
  topics: [],
  about: 'A turn puts one head on its face, and if you like, one more coin to its left changes sides too. List every first turn that wins.',

  task: [
    'Coins lie in a row on the kitchen table. In the text `coins`, H stands for a coin that shows its head and T for one that shows its tail. You and your sister take turns.',
    'In a turn you choose a coin that shows its head and turn it to its tail. If you like, you turn one more coin in the same turn: any one further to the left, and it may go from tail to head or from head to tail.',
    'Whoever finds no head any more cannot move and loses. You begin, and your sister never makes a mistake. Return all first turns with which you can win for certain. Write each as `[place, second]`: the coin that goes from head to tail, and the second coin, or 0 if you leave that out. Places count from 1. List the turns by their place, from left to right. If none wins, return an empty list.',
  ],
  call: {
    name: 'winningTurns',
    takes: { coins: { type: 'string', label: 'Coins from left to right', letters: 'HT', lettersSay: 'only H and T', least: 1, upTo: 200000, most: 7 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { coins: 'THHHTH' }, out: [[2, 1], [3, 0], [6, 5]], why: 'Three turns win. In two of them a tail becomes a head, and in one only coin 3 is turned. No turn that puts coin 4 on its face is good.' },
    { in: { coins: 'HHHHTH' }, out: [[2, 0], [3, 1], [6, 4]], why: 'With coin 6 you turn coin 4 as well, which shows a head already. Both show tails then.' },
    { in: { coins: 'HTTHH' }, out: [], why: 'Whatever you turn here, your sister has an answer that wins.' },
  ],
  limits: [
    { is: '1 to 200,000 coins', so: 'With 200,000 heads there are 20 billion different first turns. Trying each of them is too slow, even if you could judge it at once.' },
  ],
  hints: [
    'Put a single head at place 5 and nothing but tails around it. What can the row look like after one turn? Do you know a game with one pile that has just these moves?',
    'Two heads lie at places 5 and 3. Which turn leaves your sister a row that is lost for her? Compare it with two piles of 5 and 3 stones.',
    'Each head is a pile as high as its place. Work out the XOR of all places. What does the pile i have to become so that 0 comes out, and when may you do that?',
  ],
  asks: {
    views: { row: { type: 'grid', look: 'table', label: 'the row of coins' } },
    *steps({ coins }) {
      const show = (say, now = coins, tone = {}) => { const { rows, top, tone: t } = draw(now, tone, []); return { say, row: { rows: [rows[0]], top, tone: t } } }
      yield show('Six coins. Four of them show their heads, and the places count from 1. You begin.')
      yield show('Coin 3 goes from head to tail. That alone is a whole turn.', 'THTHTH', { now: [3] })
      yield show('Or coin 6 goes to its tail, and with it coin 5, which lies further to the left, to its head.', 'THHHHT', { now: [6], pair: [5] })
      yield show('Coin 4 with coin 5 is not allowed: the second coin has to lie to the left of the first.', coins, { bad: [4, 5] })
      yield show('When only tails are left, nobody can turn a head any more. Whose turn it is then has lost.', 'TTTTTT', { gone: [1, 2, 3, 4, 5, 6] })
      yield show('Three first turns win for certain: coins 2 and 1, only coin 3, or coins 6 and 5. Return [[2, 1], [3, 0], [6, 5]].', coins, { good: [2, 3, 6], pair: [1, 5] })
    },
  },
  hidden: [
    { name: 'One coin, head up', in: { coins: 'H' }, breaks: 'Counting places from 0. Then the first head seems to be a pile of nothing, but turning it wins at once.', catches: ['Counts the places from 0'] },
    { name: 'No head at all', in: { coins: 'TTT' }, breaks: 'Code that expects at least one head. Without one there is no turn.' },
    { name: 'One head at the far end', in: { coins: 'TTTTTTH' }, breaks: 'Adding a second coin although the single turn already ends the game.', catches: ['Counts the places from 0'] },
    { name: 'Two heads', in: { coins: 'THTTH' }, breaks: 'Turning only one coin. That leaves one head to your sister, and she ends the game.', catches: ['Turns only one coin'] },
    { name: 'An even number of heads', in: { coins: 'TTTHTHTHHT' }, breaks: 'Judging by whether the number of heads is odd. Four heads lie here, and turning the coins 6 and 5 wins.', catches: ['Judges by the number of heads'] },
    { name: 'Second coin shows a head', in: { coins: 'HHHTHTH' }, breaks: 'Believing that a second coin has to be a tail. Here a pair of heads vanishes in one turn.', catches: ['Second coin only from tail to head'] },
    { name: 'Second coin shows a tail', in: { coins: 'HHTH' }, breaks: 'Believing that a turn can only remove heads. Here pile 4 has to become 3, and coin 3 shows its tail.', catches: ['Second coin only from head to tail'] },
    { name: 'The partner lies to the right', in: { coins: 'HTHTTTTTT' }, breaks: 'Forgetting that the second coin has to be further left. Place 1 would need a partner at place 3.', catches: ['Second coin also to the right'] },
    { name: 'Lost with many heads', in: { coins: 'HHHTHTTTTHTTTTH' }, breaks: 'Code that always finds something. All places together give 0 here, so there is nothing to list.' },
    { name: 'Largest size, only heads', size: 200000, make: 'worst', want: ({ coins: { length: n } }) => { const total = [n, 1, n + 1, 0][n % 4]; return upTo(n).map((i) => i + 1).filter((i) => (i ^ total) < i).map((i) => [i, i ^ total]) }, breaks: 'Trying each second coin for each head. That makes 20 billion pairs.', catches: ['try-every-row', 'try-each-second-coin'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => ({ coins: Array.from({ length: n }, () => (r.chance(0.9) ? 'H' : 'T')).join('') }), breaks: 'Any way that looks at pairs of coins. Tens of thousands of heads have a partner, and all of them are asked for.', catches: ['try-every-row', 'try-each-second-coin: python, js, java'], near: ['try-each-second-coin: cpp'] },
    { name: 'Many tails, two heads at the end', size: 200000, make: (r, n) => ({ coins: 'T'.repeat(n - 2) + 'HH' }), want: ({ coins: { length: n } }) => [[n, n - 1]], breaks: 'Stopping the search for partners too early. The only one lies next to the last coin.', catches: ['try-every-row'] },
  ],
  random: (r, n) => ({ coins: r.word(n ?? r.int(1, 7), 'HT') }),
  worst: (n) => ({ coins: 'H'.repeat(n) }),

  approaches: [
    {
      id: 'try-every-row',
      name: 'Play every row to the end and remember it',
      time: 'O(n² · 2ⁿ)', space: 'O(n · 2ⁿ)', growth: false,
      cost: 'Each coin has two sides, so n coins can lie in 2ⁿ ways, and from each of them up to n² / 2 turns are tried. 8 coins make 256 rows, 40 coins a trillion.',
      idea: [
        'A row is lost if nobody can turn a head, or if every turn leaves the other one a row that is won. It is won if at least one turn leads to a lost row.',
        'So write a function that tries all turns and asks itself about the row that comes out. Keep each mark, because the same row is reached in many orders.',
        'At the end try the first turns once more, and list those that lead to a lost row.',
      ],
      right: 'Of all coins that change in a turn, the one on the right goes from head to tail. So a row never comes back, each game ends, and the marks rest on rows that were settled before. Nothing is left out: the function looks at every second coin and at none.',
      use: 'For rows of about 15 coins, and to check whether a quick rule is right.',
      views: { row: { type: 'grid', look: 'table', label: 'the row that is looked at' }, lost: { type: 'set', label: 'lost rows so far' } },
      *steps({ coins }) {
        const known = new Map(), lost = [], n = coins.length, good = []
        const row = (now, tone = {}) => { const d = draw(now, tone, []); return { rows: [d.rows[0]], top: d.top, tone: d.tone } }
        const moves = (now) => heads(now).flatMap((i) => upTo(i).map((j) => [i, j, turned(now, i, j)]))
        const show = (at, say, now, tone = {}, look = []) => ({ at, say, row: row(now, tone), lost: { cells: [...lost], tone: { now: look.filter((x) => lost.includes(x)) } } })
        function* wins(now) {
          if (known.has(now)) return known.get(now)
          for (const [, , to] of moves(now)) if (!(yield* wins(to))) { known.set(now, true); return true }
          known.set(now, false); lost.push(now)
          const own = heads(now)
          yield show(['lost'], own.length ? `${now} is lost: ${moves(now).length === 1 ? 'the only turn leaves' : `all ${moves(now).length} turns leave`} a row that is won for the other one.` : 'Only tails: no turn is possible, so this row is lost.', now, { bad: own }, [now])
          return false
        }
        yield show(['first'], `Try each first turn of ${coins}, and play on until it is clear who wins. ${n} coins can lie in ${2 ** n} ways.`, coins)
        for (const [i, j, to] of moves(coins)) if (!(yield* wins(to))) { good.push([i, j]); yield show(['first', 'keep'], `Turning ${told([i, j])} gives ${to}. That is lost for your sister, so [${i}, ${j}] belongs to the answer.`, to, { now: [i], pair: j ? [j] : [] }, [to]) }
        yield show(['end'], good.length ? `All first turns are tried. ${good.length === 1 ? 'One of them wins' : `${good.length} of them win`}.` : 'All first turns are tried, and none wins. Return an empty list.', coins, { good: good.map(([i]) => i) })
        return good
      },
      code: {
        python: `
def winning_turns(coins):
    known = {}

    def turns(row):
        for i, coin in enumerate(row, 1):
            if coin == "H":
                rest = row[:i - 1] + "T" + row[i:]
                yield i, 0, rest
                for j in range(1, i):
                    other = "T" if row[j - 1] == "H" else "H"
                    yield i, j, rest[:j - 1] + other + rest[j:]

    def wins(row):
        if row not in known:
            known[row] = any(not wins(after) for _, _, after in turns(row))   #@ lost
        return known[row]

    answer = []                                      #@ first
    for i, j, after in turns(coins):                 #@ first
        if not wins(after):                          #@ first
            answer.append([i, j])                    #@ keep
    return answer                                    #@ end
`,
        js: `
function winningTurns(coins) {
  const known = new Map();
  function turns(row) {
    const all = [];
    for (let i = 1; i <= row.length; i++) {
      if (row[i - 1] !== 'H') continue;
      const rest = row.slice(0, i - 1) + 'T' + row.slice(i);
      all.push([i, 0, rest]);
      for (let j = 1; j < i; j++) {
        const other = row[j - 1] === 'H' ? 'T' : 'H';
        all.push([i, j, rest.slice(0, j - 1) + other + rest.slice(j)]);
      }
    }
    return all;
  }
  function wins(row) {
    if (!known.has(row)) {
      known.set(row, turns(row).some(([, , after]) => !wins(after)));   //@ lost
    }
    return known.get(row);
  }
  const answer = [];                                 //@ first
  for (const [i, j, after] of turns(coins)) {        //@ first
    if (!wins(after)) answer.push([i, j]);           //@ first keep
  }
  return answer;                                     //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static final Map<String, Boolean> known = new HashMap<>();

  static String turn(String row, int i, int j) {
    char[] after = row.toCharArray();
    after[i - 1] = 'T';
    if (j > 0) after[j - 1] = after[j - 1] == 'H' ? 'T' : 'H';
    return new String(after);
  }

  static boolean wins(String row) {
    Boolean mark = known.get(row);
    if (mark != null) return mark;
    boolean won = false;
    for (int i = 1; i <= row.length() && !won; i++) {
      if (row.charAt(i - 1) != 'H') continue;
      for (int j = 0; j < i && !won; j++) won = !wins(turn(row, i, j));
    }
    known.put(row, won);                             //@ lost
    return won;
  }

  static int[][] winningTurns(String coins) {
    known.clear();                                   //@ first
    List<int[]> answer = new ArrayList<>();          //@ first
    for (int i = 1; i <= coins.length(); i++) {
      if (coins.charAt(i - 1) != 'H') continue;
      for (int j = 0; j < i; j++) {
        if (!wins(turn(coins, i, j))) {              //@ first
          answer.add(new int[] {i, j});              //@ keep
        }
      }
    }
    return answer.toArray(new int[0][]);             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

string turn(string row, int i, int j) {
  row[i - 1] = 'T';
  if (j > 0) row[j - 1] = row[j - 1] == 'H' ? 'T' : 'H';
  return row;
}

bool wins(const string& row, unordered_map<string, bool>& known) {
  auto mark = known.find(row);
  if (mark != known.end()) return mark->second;
  bool won = false;
  for (int i = 1; i <= (int)row.size() && !won; i++) {
    if (row[i - 1] != 'H') continue;
    for (int j = 0; j < i && !won; j++) won = !wins(turn(row, i, j), known);
  }
  return known[row] = won;                           //@ lost
}

vector<vector<int>> winningTurns(const string& coins) {
  unordered_map<string, bool> known;                 //@ first
  vector<vector<int>> answer;                        //@ first
  for (int i = 1; i <= (int)coins.size(); i++) {
    if (coins[i - 1] != 'H') continue;
    for (int j = 0; j < i; j++) {
      if (!wins(turn(coins, i, j), known)) {         //@ first
        answer.push_back({i, j});                    //@ keep
      }
    }
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'try-each-second-coin',
      name: 'Judge a turn by the XOR of the places',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A head at place i has i turns, and each one is judged with a single XOR. If all n coins show heads, that is about n² / 2 turns, 20 billion for 200,000 coins.',
      idea: [
        'A head at place 6 can vanish, or it seems to move to one of the places 1 to 5. A pile of 6 stones behaves in the same way: after a move it holds 0 to 5. So each head is a pile, and its place says how high it is.',
        'If the second coin shows a head already, both become tails. That fits as well, because two equal piles cancel out: whatever is done to one can be copied at the other.',
        'With piles, the one to move loses exactly if the XOR of all heights is 0. So work out this `total` once. A turn from i to j takes i out of it and puts j in, and it wins if `total ^ i ^ j` is 0.',
      ],
      right: 'The row and the set of piles have the same moves: each turn makes one pile i smaller, down to any j below it, where two equal piles count as none. So the same side wins, and for piles the rule with the XOR is proven. Every possible j is tried, also the 0 for “no second coin”.',
      use: 'For a few thousand coins. It needs no thought about which second coin could be the right one.',
      views: { row: ROW },
      *steps({ coins }) {
        const all = heads(coins), total = totalOf(coins), good = []
        yield { at: 'begin', say: `Read each head as a pile as high as its place: ${all.length ? spoken(all) : 'here there is none'}.`, vars: {}, row: draw(coins, { now: all }) }
        yield { at: 'total', say: all.length ? `${all.join(' ^ ')} = ${total}. ${total ? 'That is not 0, so some turn wins. A good one makes it 0.' : 'For the one to move this is lost, so no turn can be good.'}` : 'Without a head the total is 0.', vars: { total }, row: draw(coins) }
        for (const i of all) {
          const j = upTo(i).find((x) => (total ^ i ^ x) === 0)
          if (j !== undefined) good.push([i, j])
          yield { at: j === undefined ? 'try' : ['try', 'keep'], vars: { total }, say: j === undefined ? `Pile ${i} could become ${i === 1 ? '0' : `0 to ${i - 1}`}. None of these makes the total 0.` : `Pile ${i} could become ${i === 1 ? '0' : `0 to ${i - 1}`}. With ${j} the total is 0: ${total} ^ ${i} ^ ${j} = 0. Keep [${i}, ${j}].`, row: draw(coins, { [j === undefined ? 'bad' : 'good']: [i], pair: upTo(i).filter((x) => x && x !== j), ...(j ? { now: [j] } : {}) }) }
        }
        yield { at: 'end', say: good.length ? `${good.length === 1 ? 'One turn wins' : `${good.length} turns win`}.` : 'Nothing was kept, so return an empty list.', vars: { total }, row: draw(coins, { good: good.map(([i]) => i) }) }
        return good
      },
      code: {
        python: `
def winning_turns(coins):
    total = 0                                        #@ begin
    for i, coin in enumerate(coins, 1):
        if coin == "H":
            total ^= i                               #@ total
    answer = []                                      #@ total
    for i, coin in enumerate(coins, 1):
        if coin == "H":
            for j in range(i):                       #@ try
                if total ^ i ^ j == 0:               #@ try
                    answer.append([i, j])            #@ keep
    return answer                                    #@ end
`,
        js: `
function winningTurns(coins) {
  let total = 0;                                     //@ begin
  for (let i = 1; i <= coins.length; i++) {
    if (coins[i - 1] === 'H') total ^= i;            //@ total
  }
  const answer = [];                                 //@ total
  for (let i = 1; i <= coins.length; i++) {
    if (coins[i - 1] !== 'H') continue;
    for (let j = 0; j < i; j++) {                    //@ try
      if ((total ^ i ^ j) === 0) answer.push([i, j]);   //@ try keep
    }
  }
  return answer;                                     //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[][] winningTurns(String coins) {
    int total = 0;                                   //@ begin
    for (int i = 1; i <= coins.length(); i++) {
      if (coins.charAt(i - 1) == 'H') total ^= i;    //@ total
    }
    List<int[]> answer = new ArrayList<>();          //@ total
    for (int i = 1; i <= coins.length(); i++) {
      if (coins.charAt(i - 1) != 'H') continue;
      for (int j = 0; j < i; j++) {                  //@ try
        if ((total ^ i ^ j) == 0) answer.add(new int[] {i, j});   //@ try keep
      }
    }
    return answer.toArray(new int[0][]);             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> winningTurns(const string& coins) {
  const int n = coins.size();
  int total = 0;                                     //@ begin
  for (int i = 1; i <= n; i++) {
    if (coins[i - 1] == 'H') total ^= i;             //@ total
  }
  vector<vector<int>> answer;                        //@ total
  for (int i = 1; i <= n; i++) {
    if (coins[i - 1] != 'H') continue;
    for (int j = 0; j < i; j++) {                    //@ try
      if ((total ^ i ^ j) == 0) answer.push_back({i, j});   //@ try keep
    }
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'work-out-the-partner',
      name: 'Work the second coin out',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two walks along the row with one XOR for each head. 200,000 coins take less than a millisecond in C++, apart from writing the answer down.',
      idea: [
        'The heads are piles as high as their places, and a row is lost for the one to move if the XOR of these places is 0. Write the places as sums of 1, 2, 4 and so on: then each of these numbers occurs an even number of times.',
        'Take the head at place i away from the total, and `total ^ i` is left for all others. The pile i has to become exactly this number, so that both sides cancel out. There is nothing to search for.',
        'The turn is allowed if this number is smaller than i, because the second coin lies to the left. 0 means that no second coin is turned.',
      ],
      right: 'Equal numbers cancel out in XOR, so `total ^ i ^ j` is 0 for one single j, which is `total ^ i`. Hence no place has two good turns, and none is missed. If the total is not 0, its largest part occurs in some place i, and there `total ^ i` is smaller than i, so at least one turn wins. If it is 0, the partner would be i itself, and that is no turn.',
      use: 'Whenever a position falls into parts like piles and the good moves are wanted, not only who wins.',
      views: { row: ROW, parts: { type: 'grid', look: 'table', label: 'places as sums of 1, 2, 4, …' } },
      *steps({ coins }) {
        const all = heads(coins), total = totalOf(coins), good = [], n = coins.length, groups = groupsOf(n)
        let sum = 0
        yield { at: 'begin', say: all.length ? 'Each head is a pile as high as its place. Write these heights as sums, one below the other.' : 'There is no head, so there is no pile.', vars: { total: 0 }, row: draw(coins, { now: all }), parts: split(all, n, 0) }
        for (const [k, i] of all.entries()) { sum ^= i; if (k === all.length - 1) { const odd = groups.filter((g) => sum & g); yield { at: 'total', say: odd.length ? `${spoken(odd)} ${odd.length === 1 ? 'occurs' : 'occur'} an odd number of times. So the total is ${total}, and a good turn has to bring it to 0.` : 'Each of these numbers occurs an even number of times. The total is 0, and this row is lost for you.', vars: { total }, row: draw(coins), parts: split(all, n, sum, { now: odd.map((g) => [all.length, groups.indexOf(g)]) }) } } }
        for (const [k, i] of all.entries()) {
          const j = i ^ total, fits = j < i, where = j > n ? 'which lies behind the end of the row' : j === i ? 'the coin itself' : 'further to the right'
          if (fits) good.push([i, j])
          yield { at: fits ? ['partner', 'keep'] : 'partner', vars: { total }, say: fits ? `Place ${i}: ${i} ^ ${total} = ${j}. ${j ? `Turn coin ${j} as well, and everything cancels out.` : 'Turn this coin alone, and everything cancels out.'} Keep [${i}, ${j}].` : `Place ${i}: ${i} ^ ${total} = ${j}, ${where}. So coin ${i} begins no winning turn.`, row: fits ? draw(turned(coins, i, j), { good: [i], now: [j] }) : draw(coins, { bad: [i], ...(j <= n && j !== i ? { gone: [j] } : {}) }), parts: split(all.map((x) => (x === i && fits ? j : x)), n, fits ? 0 : total, { [fits ? 'good' : 'bad']: groups.map((_, c) => [k, c]) }) }
        }
        yield { at: 'end', say: good.length ? `Return ${good.length === 1 ? 'this one turn' : `these ${good.length} turns`}: ${good.map(([i, j]) => `[${i}, ${j}]`).join(', ')}.` : 'No turn wins, so return an empty list.', vars: { total }, row: draw(coins, { good: good.map(([i]) => i) }), parts: split(all, n, total) }
        return good
      },
      code: {
        python: `
def winning_turns(coins):
    total = 0                                        #@ begin
    for i, coin in enumerate(coins, 1):
        if coin == "H":
            total ^= i                               #@ total
    answer = []
    for i, coin in enumerate(coins, 1):
        if coin == "H" and i ^ total < i:            #@ partner
            answer.append([i, i ^ total])            #@ keep
    return answer                                    #@ end
`,
        js: `
function winningTurns(coins) {
  let total = 0;                                     //@ begin
  for (let i = 1; i <= coins.length; i++) {
    if (coins[i - 1] === 'H') total ^= i;            //@ total
  }
  const answer = [];
  for (let i = 1; i <= coins.length; i++) {
    if (coins[i - 1] === 'H' && (i ^ total) < i) {   //@ partner
      answer.push([i, i ^ total]);                   //@ keep
    }
  }
  return answer;                                     //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[][] winningTurns(String coins) {
    int total = 0;                                   //@ begin
    for (int i = 1; i <= coins.length(); i++) {
      if (coins.charAt(i - 1) == 'H') total ^= i;    //@ total
    }
    List<int[]> answer = new ArrayList<>();
    for (int i = 1; i <= coins.length(); i++) {
      if (coins.charAt(i - 1) == 'H' && (i ^ total) < i) {   //@ partner
        answer.add(new int[] {i, i ^ total});        //@ keep
      }
    }
    return answer.toArray(new int[0][]);             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> winningTurns(const string& coins) {
  const int n = coins.size();
  int total = 0;                                     //@ begin
  for (int i = 1; i <= n; i++) {
    if (coins[i - 1] == 'H') total ^= i;             //@ total
  }
  vector<vector<int>> answer;
  for (int i = 1; i <= n; i++) {
    if (coins[i - 1] == 'H' && (i ^ total) < i) {    //@ partner
      answer.push_back({i, i ^ total});              //@ keep
    }
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the places from 0',
      js: `
function winningTurns(coins) {
  let total = 0;
  for (let i = 0; i < coins.length; i++) if (coins[i] === 'H') total ^= i;
  const answer = [];
  for (let i = 0; i < coins.length; i++) {
    if (coins[i] === 'H' && (i ^ total) < i) answer.push([i + 1, (i ^ total) + 1]);
  }
  return answer;
}
`,
    },
    {
      name: 'Turns only one coin',
      js: `
function winningTurns(coins) {
  let total = 0;
  for (let i = 1; i <= coins.length; i++) if (coins[i - 1] === 'H') total ^= i;
  const answer = [];
  for (let i = 1; i <= coins.length; i++) if (coins[i - 1] === 'H' && i === total) answer.push([i, 0]);
  return answer;
}
`,
    },
    {
      name: 'Second coin only from tail to head',
      js: `
function winningTurns(coins) {
  let total = 0;
  for (let i = 1; i <= coins.length; i++) if (coins[i - 1] === 'H') total ^= i;
  const answer = [];
  for (let i = 1; i <= coins.length; i++) {
    const j = i ^ total;
    if (coins[i - 1] === 'H' && j < i && (j === 0 || coins[j - 1] === 'T')) answer.push([i, j]);
  }
  return answer;
}
`,
    },
    {
      name: 'Second coin only from head to tail',
      js: `
function winningTurns(coins) {
  let total = 0;
  for (let i = 1; i <= coins.length; i++) if (coins[i - 1] === 'H') total ^= i;
  const answer = [];
  for (let i = 1; i <= coins.length; i++) {
    const j = i ^ total;
    if (coins[i - 1] === 'H' && j < i && (j === 0 || coins[j - 1] === 'H')) answer.push([i, j]);
  }
  return answer;
}
`,
    },
    {
      name: 'Second coin also to the right',
      js: `
function winningTurns(coins) {
  let total = 0;
  for (let i = 1; i <= coins.length; i++) if (coins[i - 1] === 'H') total ^= i;
  const answer = [];
  for (let i = 1; i <= coins.length; i++) {
    const j = i ^ total;
    if (coins[i - 1] === 'H' && j !== i && j <= coins.length) answer.push([i, j]);
  }
  return answer;
}
`,
    },
    {
      name: 'Judges by the number of heads',
      js: `
function winningTurns(coins) {
  const places = [];
  for (let i = 1; i <= coins.length; i++) if (coins[i - 1] === 'H') places.push(i);
  return places.length % 2 ? places.map((i) => [i, 0]) : [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the places from 0', text: 'The place is the height of the pile, so it has to say how many moves the head has. The first coin has one move, turning it alone. With places from 0 it would have none, and every other pile would be one stone too low.', wrong: 'Counts the places from 0', shows: { coins: 'TTH' } },
    { title: 'Calling every head a move of its own', text: 'If each turn took away exactly one head, only odd or even would count. The second coin spoils that: a turn can leave as many heads as before, one less or two less.', wrong: 'Judges by the number of heads', shows: { coins: 'HHH' } },
    { title: 'Leaving out a second coin that shows a head', text: 'It feels like wasting a head, and for the picture with the piles it seems to put two piles on one place. But both coins become tails, and two equal piles are worth as much as none.', wrong: 'Second coin only from tail to head', shows: { coins: 'HTH' } },
    { title: 'Looking for the partner on both sides', text: 'The XOR always names one place that would make the total 0. It can lie to the right of the head, and there no second coin may be turned. So compare the two places before you write the turn down.', wrong: 'Second coin also to the right', shows: { coins: 'HTHT' } },
  ],
  questions: [
    { q: 'How do you recognise a pile in such a game?', a: 'Look at a single piece alone and list where it can go. If it can reach every smaller place and vanish, and nothing else, it behaves like a pile. That it is a coin, a checker on a strip or a step of a ladder makes no difference.' },
    { q: 'But a second coin can make a new head. Is that not one head more than before?', a: 'No, because the first coin always loses its head in the same turn. So the number of heads never grows, and the turned pair looks as if one head had moved to the left.' },
    { q: 'What changes if a third coin may be turned too?', a: 'Then a head can go to two places at once, and its worth is no longer its place. You would work the worth out place by place as the smallest number that no turn reaches. The rule with the XOR of all worths stays the same.' },
    { q: 'Why must the coin on the right go from head to tail?', a: 'Without this rule the game need not end. Two players could turn the same coin to and fro forever. With it each turn lowers the row in a fixed order, so at some time only tails are left.' },
  ],
  related: ['piles-of-stones', 'which-first-move-wins', 'coins-on-a-staircase', 'piles-with-allowed-moves', 'smallest-number-that-cannot-be-reached'],
}
