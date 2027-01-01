const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sumOf = (xs) => xs.reduce((s, x) => s + x, 0)
const rising = (xs) => [...xs].sort((a, b) => a - b)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// A row of amounts from 0 on, ten in a line. When there are many lines, only those that hold something in the end
const linesOf = (total, last) => upTo(Math.floor(total / 10) + 1).filter((t) => total < 60 || last.some((v, a) => v && Math.floor(a / 10) === t))
const wide = (total) => Math.min(10, total + 1)
const places = (n) => (n === 1 ? '1 place' : `${n} places`)

export default {
  rank: 20004,
  title: 'Which amounts can be paid exactly',
  known: ['subset sum'],
  also: ['money sums', 'all distinct subset sums', 'every sum you can make with coins', 'possible totals of a set of coins'],
  level: 'easy',
  parts: { 'dp-grids': 'subset-sum' },
  tags: ['dynamic programming', 'hash set', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'A machine gives no change. List every amount that can be paid to the cent with the coins in your pocket.',

  task: [
    'A ticket machine takes coins but gives no change. `coins` holds the values of the coins in your pocket. Two of them may have the same value, and each coin can be put in only once.',
    'Return all amounts that you can pay exactly with one or more of these coins, from the smallest to the largest. An amount that can be paid in several ways stands in the list once.',
  ],
  call: {
    name: 'payableAmounts',
    takes: { coins: { type: 'int[]', label: 'Values of the coins', min: 1, max: 1000, least: 1, upTo: 100, most: 5 } },
    gives: 'int[]',
    valid: ({ coins }) => (sumOf(coins) <= 10000 ? undefined : 'All coins together may be worth at most 10,000.'),
  },
  examples: [
    { in: { coins: [3, 2, 3] }, out: [2, 3, 5, 6, 8], why: 'The two coins of 3 make 6, and with the 2 they make 8. There are two ways to pay 5, but 5 stands there once. 4 would need the 2 twice.' },
    { in: { coins: [1, 7, 2] }, out: [1, 2, 3, 7, 8, 9, 10], why: 'Here each of the seven selections has its own amount. 4, 5 and 6 are out of reach.' },
    { in: { coins: [5, 5] }, out: [5, 10], why: 'It does not matter which of the two coins you take for 5. Both together make 10.' },
  ],
  limits: [
    { is: '1 to 100 coins', so: '100 coins can be chosen in 2¹⁰⁰ ways, a number with 31 digits.' },
    { is: 'Values from 1 to 1,000, all together up to 10,000', met: ({ coins }) => sumOf(coins) === 10000, so: 'So there are at most 10,000 different amounts, however many selections there are.' },
  ],
  hints: [
    'Suppose you know all amounts for the first few coins. One more coin turns up in your pocket. Which amounts are new?',
    'How many different amounts can there be at all? Compare that with the number of selections.',
    'Make a row with a yes or a no for every amount from 0 up to the sum of all coins. What does a coin of 3 do to this row, and from which end do you have to work so that it is used only once?',
  ],
  asks: {
    views: { coins: { type: 'row', label: 'coins in the pocket', index: false }, amounts: { type: 'row', label: 'amounts that can be paid', index: false } },
    *steps({ coins }) {
      const draw = (say, tone, cells, now = []) => ({ say, coins: { cells: coins, tone }, amounts: { cells: [...cells, ...Array(5 - cells.length).fill('')], tone: { now } } })
      yield draw('Three coins, and the machine gives no change.', {}, [])
      yield draw('One coin alone pays 2 or 3.', { now: [0, 1, 2] }, [2, 3], [0, 1])
      yield draw('3 + 2 makes 5. With the other 3 it is 5 again, and that is no new amount.', { pair: [0, 1], now: [2] }, [2, 3, 5], [2])
      yield draw('4 cannot be paid. The 2 would have to go in twice, and it is there once.', { bad: [1] }, [2, 3, 5])
      yield draw('Both coins of 3 make 6, and all three make 8.', { pair: [0, 2], now: [1] }, [2, 3, 5, 6, 8], [3, 4])
      yield draw('Return the five amounts, the smallest first: 2, 3, 5, 6, 8.', {}, [2, 3, 5, 6, 8])
    },
  },
  hidden: [
    { name: 'One small coin', in: { coins: [1] }, breaks: 'Listing 0 as well. Paying nothing is what the empty selection does, but at least one coin has to go in.' },
    { name: 'Two different coins', in: { coins: [2, 3] }, breaks: 'Going through the row from the small end. The coin of 2 then finds itself at 2 and pays 4 alone.', catches: ['Uses a coin more than once', 'Begins with the first coin instead of 0'] },
    { name: 'Three equal coins', in: { coins: [4, 4, 4] }, breaks: 'Throwing out equal coins at the start. They are three coins, and with all of them 12 can be paid.', catches: ['Equal coins count only once', 'Lists equal amounts again and again'] },
    { name: 'The first and the last one', in: { coins: [2, 9, 5] }, breaks: 'Adding up only coins that lie next to each other. 2 and 5 make 7, and the 9 between them stays in the pocket.', catches: ['Only coins that lie side by side'] },
    { name: 'One digit and two digits', in: { coins: [9, 8] }, breaks: 'Sorting the amounts as texts. Then 17 stands before 8 and 9, because its first digit is smaller.', catches: ['Sorts the amounts as texts'] },
    { name: 'Two ways to one amount', in: { coins: [1, 3, 2] }, breaks: 'Writing down every selection. 3 can be paid with one coin and with two, and so it would stand in the list twice.', catches: ['Lists equal amounts again and again'] },
    { name: 'The most valuable coins', size: 10, make: (r, n) => ({ coins: Array(Math.min(n, 10)).fill(1000) }), want: ({ coins }) => coins.map((_, i) => 1000 * (i + 1)), breaks: 'A row that ends at the largest coin. It has to reach up to the sum of all coins, and that is 10,000 here.', catches: ['Equal coins count only once'] },
    { name: 'Most coins, all alike', size: 100, make: (r, n) => ({ coins: Array(n).fill(100) }), want: ({ coins }) => coins.map((_, i) => 100 * (i + 1)), breaks: 'Trying every selection. 2¹⁰⁰ of them lead to only 100 amounts.', catches: ['every-selection', 'Equal coins count only once'] },
    { name: 'Most coins, every amount', size: 100, make: (r, n) => ({ coins: r.shuffle(upTo(n).map((i) => i + 1)) }), want: ({ coins }) => upTo(sumOf(coins)).map((i) => i + 1), breaks: 'Sorting as texts or going through the row from the front. Here every amount up to the total can be paid, and the list is long.', catches: ['every-selection', 'Sorts the amounts as texts'] },
    { name: 'Most coins, all small or all large', size: 100, make: (r, n) => ({ coins: r.list(n, (i) => (i % 2 ? 1 : 199)) }), breaks: 'Using a coin more than once. With 50 coins of 1 no amount from 51 to 198 can be paid, but one coin of 1 that is used again and again reaches all of them.', catches: ['every-selection', 'Uses a coin more than once'] },
    { name: 'Most coins, by chance', size: 100, make: 'random', breaks: 'Listing each amount as often as there are selections for it. Here almost every amount has a huge number of them.', catches: ['every-selection', 'Lists equal amounts again and again', 'Begins with the first coin instead of 0'] },
  ],
  random: (r, n) => ({ coins: n ? r.ints(n, 1, 100) : r.ints(r.int(1, 5), 1, r.pick([4, 9, 15])) }),

  approaches: [
    {
      id: 'every-selection',
      name: 'Add up every selection',
      time: 'O(2ⁿ)', space: 'O(2ⁿ)', growth: false,
      cost: 'n is the number of coins. Each coin doubles the number of selections: 20 coins make a million, and 40 coins already a million million.',
      idea: [
        'Every coin goes into the machine or stays in the pocket. Go through the coins one after the other and try both, with the sum of the coins so far.',
        'After the last coin the sum is one of the amounts. Put it into a set, which keeps equal amounts only once. At the end take out the 0 of the empty selection and sort.',
      ],
      right: 'A selection is nothing but one decision for each coin, and every combination of decisions is tried. So each amount that can be paid gets into the set, and nothing else does, because every sum comes from real coins used once.',
      use: 'For up to about 20 coins, or to check the faster ways.',
      views: { coins: { type: 'row', label: 'coins in the pocket', index: false }, found: { type: 'set', label: 'amounts found so far' } },
      *steps({ coins }) {
        const found = new Set()
        const draw = (at, say, vars, taken = [], now = []) => ({ at, say, vars, coins: { cells: coins, tone: { now: taken, gone: now.length ? upTo(coins.length).filter((i) => !taken.includes(i)) : [] } }, found: { cells: [...found], tone: { now } } })
        yield draw('ask', `Each coin goes in or stays in the pocket. With ${coins.length === 1 ? '1 coin' : `${coins.length} coins`} that makes ${2 ** coins.length} selections.`, {})
        function* choose(i, sum, taken) {
          if (i < coins.length) { yield* choose(i + 1, sum, taken); yield* choose(i + 1, sum + coins[i], [...taken, i]); return }
          const old = found.has(sum)
          found.add(sum)
          yield draw('found', taken.length ? `${taken.length > 1 ? `${taken.map((k) => coins[k]).join(' + ')} = ${sum}` : `The coin of ${sum} alone`}. ${old ? `${sum} is in the set already.` : `${sum} is new.`}` : 'No coin at all: 0. It is taken out again at the end.', { total: sum }, taken, [sum])
        }
        yield* choose(0, 0, [])
        found.delete(0)
        const amounts = rising(found)
        found.clear(); amounts.forEach((a) => found.add(a))
        yield draw(['drop', 'end'], `Without the 0, and sorted: ${amounts.length === 1 ? '1 amount' : `${amounts.length} amounts`}.`, {}, [], [])
        return amounts
      },
      code: {
        python: `
def payable_amounts(coins):
    found = set()

    def choose(i, total):
        if i == len(coins):
            found.add(total)                               #@ found
            return
        choose(i + 1, total)
        choose(i + 1, total + coins[i])

    choose(0, 0)                                           #@ ask
    found.discard(0)                                       #@ drop
    return sorted(found)                                   #@ end
`,
        js: `
function payableAmounts(coins) {
  const found = new Set();
  function choose(i, total) {
    if (i === coins.length) {
      found.add(total);                                    //@ found
      return;
    }
    choose(i + 1, total);
    choose(i + 1, total + coins[i]);
  }
  choose(0, 0);                                            //@ ask
  found.delete(0);                                         //@ drop
  return [...found].sort((a, b) => a - b);                 //@ end
}
`,
        java: `
import java.util.TreeSet;

class Solution {
  static int[] payableAmounts(int[] coins) {
    TreeSet<Integer> found = new TreeSet<>();
    choose(coins, 0, 0, found);                            //@ ask
    found.remove(0);                                       //@ drop
    return found.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }

  static void choose(int[] coins, int i, int total, TreeSet<Integer> found) {
    if (i == coins.length) {
      found.add(total);                                    //@ found
      return;
    }
    choose(coins, i + 1, total, found);
    choose(coins, i + 1, total + coins[i], found);
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

void choose(const vector<int>& coins, size_t i, int total, set<int>& found) {
  if (i == coins.size()) {
    found.insert(total);                                   //@ found
    return;
  }
  choose(coins, i + 1, total, found);
  choose(coins, i + 1, total + coins[i], found);
}

vector<int> payableAmounts(const vector<int>& coins) {
  set<int> found;
  choose(coins, 0, 0, found);                              //@ ask
  found.erase(0);                                          //@ drop
  return vector<int>(found.begin(), found.end());          //@ end
}
`,
      },
    },
    {
      id: 'set-of-amounts',
      name: 'Keep a set of amounts and let it grow',
      time: 'O(n · S)', space: 'O(S)', growth: false,
      cost: 'n is the number of coins and S the sum of all coins. Each coin goes through the amounts found so far, and there are never more than S + 1. 100 coins and a sum of 10,000 make about half a million additions.',
      idea: [
        'Begin with an empty pocket: only 0 can be paid. Now pick up one coin after the other. Everything you could pay before you can still pay, and also each of these amounts plus the new coin.',
        'A set keeps the amounts, so equal ones melt into one at once. That is the difference to trying all selections: many selections with the same sum go on as one single number.',
        'Work out all new amounts before you put them in. Otherwise the coin would meet amounts that contain it already.',
      ],
      right: 'A payment with the coins so far either does without the last one, then its amount was in the set before, or uses it, then the rest of the payment was in the set before. Both cases get into the new set, and nothing else. How an amount came about makes no difference to the coins that follow.',
      use: 'When there are few different amounts but large values, for example five coins of some millions each. A row with a place for each amount would be far too long then.',
      views: { coins: { type: 'row', label: 'coins in the pocket', index: false }, amounts: { type: 'set', label: 'what can be paid so far' } },
      *steps({ coins }) {
        const amounts = new Set([0])
        const draw = (at, say, vars, now, tone = {}) => ({ at, say, vars, coins: { cells: coins, tone: now === undefined ? {} : { now: [now], gone: upTo(coins.length).slice(now + 1) } }, amounts: { cells: [...amounts], tone } })
        yield draw('begin', 'An empty pocket can only pay 0.', {})
        for (const [i, coin] of coins.entries()) {
          const before = [...amounts], more = before.map((a) => a + coin), fresh = more.filter((a) => !amounts.has(a))
          yield draw('coin', `Pick up the ${coin}. Add it to ${before.length === 1 ? 'the 0' : `each of the ${before.length} amounts`}: ${more.length > 7 ? `${more.slice(0, 5).join(', ')} and so on` : spoken(more)}.`, { coin }, i, { pair: before })
          more.forEach((a) => amounts.add(a))
          yield draw('add', fresh.length === more.length ? `${fresh.length === 1 ? 'That is a new amount' : 'All of them are new'}. The set holds ${amounts.size} now.` : `${fresh.length ? `${spoken(fresh.slice(0, 7))} ${fresh.length === 1 ? 'is' : 'are'} new. ` : ''}The others were there already and stay there once.`, { coin }, i, { good: fresh })
        }
        const answer = rising(amounts).slice(1)
        amounts.clear(); answer.forEach((a) => amounts.add(a))
        yield draw(['drop', 'end'], 'Take out the 0 and sort the rest.', {}, undefined, { good: answer })
        return answer
      },
      code: {
        python: `
def payable_amounts(coins):
    amounts = {0}                                          #@ begin
    for coin in coins:
        more = [a + coin for a in amounts]                 #@ coin
        amounts.update(more)                               #@ add
    amounts.discard(0)                                     #@ drop
    return sorted(amounts)                                 #@ end
`,
        js: `
function payableAmounts(coins) {
  const amounts = new Set([0]);                            //@ begin
  for (const coin of coins) {
    const more = [...amounts].map((a) => a + coin);        //@ coin
    for (const a of more) amounts.add(a);                  //@ add
  }
  amounts.delete(0);                                       //@ drop
  return [...amounts].sort((a, b) => a - b);               //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

class Solution {
  static int[] payableAmounts(int[] coins) {
    Set<Integer> amounts = new HashSet<>();
    amounts.add(0);                                        //@ begin
    for (int coin : coins) {
      List<Integer> more = new ArrayList<>();
      for (int a : amounts) more.add(a + coin);            //@ coin
      amounts.addAll(more);                                //@ add
    }
    amounts.remove(0);                                     //@ drop
    return amounts.stream().mapToInt(Integer::intValue).sorted().toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> payableAmounts(const vector<int>& coins) {
  unordered_set<int> amounts = {0};                        //@ begin
  for (int coin : coins) {
    vector<int> more;
    for (int a : amounts) more.push_back(a + coin);        //@ coin
    amounts.insert(more.begin(), more.end());              //@ add
  }
  amounts.erase(0);                                        //@ drop
  vector<int> answer(amounts.begin(), amounts.end());
  sort(answer.begin(), answer.end());                      //@ end
  return answer;                                           //@ end
}
`,
      },
    },
    {
      id: 'row-of-yes-and-no',
      name: 'A row of yes and no, from the back',
      time: 'O(n · S)', space: 'O(S)', growth: false,
      cost: 'n is the number of coins and S the sum of all coins. Each coin looks once at every place of the row at most: 100 coins and a sum of 10,000 are a million looks, and nothing has to be sorted.',
      idea: [
        'Make a row with one place for every amount from 0 to the sum of all coins, and tick what can be paid. At the start that is only the 0.',
        'A coin of 3 moves the whole row 3 places to the right and lays it over itself: wherever one of the two has a tick, there is a tick now. So amount `a` gets its tick if `a - 3` has one.',
        'With a single row go from the largest amount down to the coin. The place you look at lies further left and has not been touched by this coin yet.',
      ],
      right: 'An amount can be paid with the coins so far if it could be paid without the new one, or if the amount without this coin could be paid. These are the two rows that are laid on top of each other. Because the walk goes from right to left, every look finds the row as it was before the coin, and no coin is used twice. Read from the left, the row is sorted by itself.',
      use: 'The usual answer as long as the sum of all coins is small enough for a row.',
      views: { coins: { type: 'row', label: 'coins in the pocket', index: false }, can: { type: 'grid', label: 'can this amount be paid?' }, moved: { type: 'grid', label: 'the row before, moved by the coin' } },
      *steps({ coins }) {
        const total = sumOf(coins), can = upTo(total + 1).map((a) => a === 0), last = coins.reduce((row, c) => row.map((v, a) => v || (a >= c && row[a - c])), can), lines = linesOf(total, last)
        // The places go into lines of ten, and a place beyond the end is left out
        const lay = (row, tone = {}) => ({ rows: lines.map((t) => upTo(wide(total)).map((k) => (row[10 * t + k] ? '✓' : ''))), top: upTo(wide(total)), left: lines.length > 1 ? lines.map((t) => 10 * t) : undefined, tone: Object.fromEntries(Object.entries({ ...tone, gone: [...(tone.gone ?? []), ...upTo(10 * Math.floor(total / 10) + 10).slice(total < 10 ? total + 1 + 10 : total + 1)] }).map(([name, list]) => [name, list.filter((a) => lines.includes(Math.floor(a / 10))).map((a) => [lines.indexOf(Math.floor(a / 10)), a % 10])])) })
        const draw = (at, say, vars, now, tone = {}, moved = [], low = {}) => ({ at, say, vars, coins: { cells: coins, tone: now === undefined ? {} : { now: [now], gone: upTo(coins.length).slice(now + 1) } }, can: lay(can, tone), moved: lay(moved, low) })
        yield draw('begin', `All coins together make ${total}, so the row goes from 0 to ${total}. Without a coin only 0 can be paid.`, { total }, undefined, { good: [0] })
        for (const [i, coin] of coins.entries()) {
          const moved = can.map((_, a) => a >= coin && can[a - coin]), ticks = upTo(total + 1).filter((a) => moved[a]), low = { pair: ticks, gone: upTo(coin) }
          yield draw('coin', `The coin of ${coin}: move the row ${places(coin)} to the right. Each tick says what can be paid with this coin.`, { coin }, i, {}, moved, low)
          const fresh = ticks.filter((a) => !can[a])
          fresh.forEach((a) => { can[a] = true })
          const twice = i === 0 && 2 * coin <= total
          yield draw('look', fresh.length ? `Lay it over the old row, from the right. ${fresh.length > 8 ? `${fresh.length} ticks are new` : `New: ${spoken(fresh)}`}.${twice ? ` The place ${2 * coin} looked at ${coin} while that was still empty, so it gets no tick.` : ''}` : 'Laid over the old row it adds nothing new.', { coin }, i, { good: fresh, ...(twice ? { bad: [2 * coin] } : {}) }, moved, low)
        }
        const answer = upTo(total + 1).filter((a) => a && can[a])
        yield draw('end', 'Read the ticks from left to right, without the 0. They are in order already.', {}, undefined, { good: answer })
        return answer
      },
      code: {
        python: `
def payable_amounts(coins):
    total = sum(coins)
    can = [False] * (total + 1)
    can[0] = True                                          #@ begin
    for coin in coins:                                     #@ coin
        for a in range(total, coin - 1, -1):
            if can[a - coin]:                              #@ look
                can[a] = True                              #@ look
    return [a for a in range(1, total + 1) if can[a]]      #@ end
`,
        js: `
function payableAmounts(coins) {
  const total = coins.reduce((sum, coin) => sum + coin, 0);
  const can = new Array(total + 1).fill(false);
  can[0] = true;                                           //@ begin
  for (const coin of coins) {                              //@ coin
    for (let a = total; a >= coin; a--) {
      if (can[a - coin]) can[a] = true;                    //@ look
    }
  }
  const amounts = [];
  for (let a = 1; a <= total; a++) if (can[a]) amounts.push(a);   //@ end
  return amounts;                                          //@ end
}
`,
        java: `
import java.util.stream.IntStream;

class Solution {
  static int[] payableAmounts(int[] coins) {
    int total = IntStream.of(coins).sum();
    boolean[] can = new boolean[total + 1];
    can[0] = true;                                         //@ begin
    for (int coin : coins) {                               //@ coin
      for (int a = total; a >= coin; a--) {
        if (can[a - coin]) can[a] = true;                  //@ look
      }
    }
    return IntStream.rangeClosed(1, total).filter(a -> can[a]).toArray();   //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> payableAmounts(const vector<int>& coins) {
  int total = accumulate(coins.begin(), coins.end(), 0);
  vector<char> can(total + 1, false);
  can[0] = true;                                           //@ begin
  for (int coin : coins) {                                 //@ coin
    for (int a = total; a >= coin; a--) {
      if (can[a - coin]) can[a] = true;                    //@ look
    }
  }
  vector<int> amounts;
  for (int a = 1; a <= total; a++) if (can[a]) amounts.push_back(a);   //@ end
  return amounts;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Uses a coin more than once',
      js: `
function payableAmounts(coins) {
  const total = coins.reduce((sum, coin) => sum + coin, 0);
  const can = new Array(total + 1).fill(false);
  can[0] = true;
  for (const coin of coins) {
    for (let a = coin; a <= total; a++) if (can[a - coin]) can[a] = true;
  }
  const amounts = [];
  for (let a = 1; a <= total; a++) if (can[a]) amounts.push(a);
  return amounts;
}
`,
    },
    {
      name: 'Equal coins count only once',
      js: `
function payableAmounts(coins) {
  const amounts = new Set([0]);
  for (const coin of new Set(coins)) for (const a of [...amounts]) amounts.add(a + coin);
  amounts.delete(0);
  return [...amounts].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Begins with the first coin instead of 0',
      js: `
function payableAmounts(coins) {
  const amounts = new Set([coins[0]]);
  for (const coin of coins.slice(1)) for (const a of [...amounts]) amounts.add(a + coin);
  return [...amounts].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Lists equal amounts again and again',
      js: `
function payableAmounts(coins) {
  let amounts = [0];
  for (const coin of coins) {
    amounts = amounts.concat(amounts.map((a) => a + coin));
    if (amounts.length > 100000) break;
  }
  return amounts.slice(1).sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Only coins that lie side by side',
      js: `
function payableAmounts(coins) {
  const amounts = new Set();
  for (let i = 0; i < coins.length; i++) {
    let sum = 0;
    for (let j = i; j < coins.length; j++) amounts.add(sum += coins[j]);
  }
  return [...amounts].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Sorts the amounts as texts',
      js: `
function payableAmounts(coins) {
  const amounts = new Set([0]);
  for (const coin of coins) for (const a of [...amounts]) amounts.add(a + coin);
  amounts.delete(0);
  return [...amounts].sort();
}
`,
    },
  ],
  mistakes: [
    { title: 'Going through the row from the small end', text: 'The coin sets a tick, and a few places later it finds this very tick and builds on it. That is right for coins you have without end, but not for the one in your pocket. Go from the large amounts to the small ones.', wrong: 'Uses a coin more than once', shows: { coins: [1, 3] } },
    { title: 'Throwing out equal coins', text: 'Equal amounts belong in the list once. Equal coins are something else: two coins of 5 are worth 10 together. Only the results go into a set, never the coins.', wrong: 'Equal coins count only once', shows: { coins: [5, 5] } },
    { title: 'Leaving the 0 in the list', text: 'The 0 is needed as a start, because a coin alone is 0 plus this coin. But at least one coin has to go in, so 0 is not an amount that is paid.' },
    { title: 'Beginning with the first coin to get rid of the 0', text: 'Then every amount contains the first coin. Each later coin can only be added to something and is never paid alone. Begin with 0 and take it out at the end.', wrong: 'Begins with the first coin instead of 0', shows: { coins: [5, 3] } },
    { title: 'Sorting numbers like words', text: 'In JavaScript `sort()` without a rule compares texts, and as a text 10 comes before 9. Give it `(a, b) => a - b`, or use the row, which is in order by itself.', wrong: 'Sorts the amounts as texts', shows: { coins: [9, 1] } },
  ],
  questions: [
    { q: 'Why not just try all selections?', a: 'With 20 coins that still works, with 100 it never ends. But the 2¹⁰⁰ selections share at most 10,000 different sums, and for the next coin only the sum matters. So it is enough to keep each sum once.' },
    { q: 'Can the row be moved in one go?', a: 'Yes, if each amount is one bit of a long number. Then the coin is a shift and the laying over is an `or`: `row |= row << coin`. In Python any number may be that long, and in C++ there is `bitset`. One step then handles 64 amounts.' },
    { q: 'What if the machine gives change?', a: 'Then a coin can also come back. Each amount has three neighbours: the coin stays out, it goes in, or it is given back. That is the question of weights on both pans of a pair of scales.' },
    { q: 'What if I have as many coins of each value as I like?', a: 'Then the walk from the small end is the right one, for a coin may now find itself again. The row needs an end of your choice, because there is no longer a largest amount.' },
    { q: 'How do I find out which coins make an amount?', a: 'Note for each amount the coin that gave it its first tick. From the amount go back by this coin and read on there. The coins you meet are different ones, because each one only builds on ticks that were older.' },
  ],
  related: ['can-some-numbers-reach-the-sum', 'sums-of-all-selections', 'how-many-selections-with-this-sum', 'split-into-two-equal-sums'],
}
