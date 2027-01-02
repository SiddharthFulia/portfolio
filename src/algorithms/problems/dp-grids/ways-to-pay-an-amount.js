const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
// rows[k][a]: in how many ways the first k values pay a
const rowsOf = (coins, amount) => {
  const rows = [upTo(amount + 1).map((a) => (a ? 0 : 1))]
  for (const coin of coins) { const row = []; rows.at(-1).forEach((above, a) => row.push(above + (a >= coin ? row[a - coin] : 0))); rows.push(row) }
  return rows
}
// The payments themselves, each written in the order of the values
const payments = (coins, amount) => {
  if (!coins.length) return amount ? [] : [[]]
  const coin = coins.at(-1), out = []
  for (let n = 0; n * coin <= amount; n++) for (const p of payments(coins.slice(0, -1), amount - n * coin)) out.push([...p, ...Array(n).fill(coin)])
  return out
}
const laid = (p) => (p.length ? p.join(' + ') : 'nothing at all')
// The calls as a tree, level by level, as far as it fits into the picture
const callsFor = (coins, amount, room = 24) => {
  const calls = [{ kinds: coins.length, rest: amount, kids: [] }]
  for (let i = 0; i < calls.length; i++) {
    const { kinds, rest } = calls[i], coin = coins[kinds - 1]
    if (kinds === 1) continue
    const next = upTo(Math.floor(rest / coin) + 1).map((n) => ({ kinds: kinds - 1, rest: rest - n * coin, kids: [] }))
    if (calls.length + next.length > room) { calls[i].cut = true; continue }
    calls[i].kids = next.map((c) => calls.push(c) - 1)
  }
  return calls
}

export default {
  rank: 342,
  title: 'Ways to pay an amount',
  known: ['restricted integer partitions'],
  also: ['coin change 2', 'count the ways to make change', 'number of coin combinations'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion', 'counting'],
  topics: ['dp-knapsack'],
  about: 'You have plenty of coins of a few values. In how many different ways can an amount be paid exactly, if the order of the coins does not matter?',

  task: [
    'A bus ticket costs `amount`, and the driver gives no change. Your pocket is full of coins: `coins` says which values there are, and of each value you have as many as you like.',
    'In how many ways can you pay the exact price? Two ways are different if they use some value a different number of times. The order in which the coins lie on the counter does not matter. Return the number of ways, 0 if there is none. The amount 0 is paid in one way: with nothing.',
  ],
  call: {
    name: 'countWays',
    takes: {
      coins: { type: 'int[]', label: 'Coin values', min: 1, max: 10000, least: 1, upTo: 6, most: 4 },
      amount: { type: 'int', label: 'Amount', min: 0, max: 10000, most: 8 },
    },
    gives: 'long',
    valid: ({ coins }) => (new Set(coins).size < coins.length ? 'Coin values: no value may stand there twice.' : undefined),
  },
  examples: [
    { in: { coins: [3, 2, 4], amount: 6 }, out: 3, why: '3 + 3, 2 + 2 + 2 and 2 + 4. The 2 and the 4 in the other order would be the same coins.' },
    { in: { coins: [5, 1], amount: 7 }, out: 2, why: '5 + 1 + 1, or seven coins of 1. Whether the 5 comes first, in the middle or last makes no difference.' },
    { in: { coins: [4, 6], amount: 7 }, out: 0, why: 'With one coin 3 or 1 is missing, and two coins are at least 8.' },
    { in: { coins: [3], amount: 0 }, out: 1, why: 'The bus is free today. You put down nothing, and that is one way.' },
  ],
  limits: [
    { is: '1 to 6 coin values, all different', so: 'A table has at most 6 rows with coins, one for each value.' },
    { is: 'Values from 1 to 10,000', so: 'A coin may be larger than the amount. Then it is of no use, but it must do no harm either.' },
    { is: 'Amounts from 0 to 10,000', so: 'With the values 1 to 6 there are over a million billion ways to pay 10,000. Nobody can go through them, and their number needs 64 bits.' },
  ],
  hints: [
    'Decide about one value first: how many coins of it do you use? Which question is left for the other values?',
    'Split all ways to pay an amount into two groups: those without any coin of the newest value, and those with at least one. How large is each group?',
    'If at least one coin of the newest value is there, put one aside. What is left is a smaller amount, still with the same values.',
  ],
  asks: {
    views: { coins: { type: 'set', label: 'values, as many coins of each as you like' }, paid: { type: 'row', label: 'on the counter', index: false } },
    *steps({ coins }) {
      const draw = (say, paid, tone = 'good') => ({ say, coins: { cells: coins, tone: { pair: [...new Set(paid)] } }, paid: { cells: paid, tone: { [tone]: upTo(paid.length) } } })
      yield draw('The ticket costs 6, and there are coins of 3, 2 and 4. How many ways are there to pay exactly 6?', [])
      yield draw('3 + 3 is one way. A value may be used more than once.', [3, 3])
      yield draw('2 + 4 is a second way.', [2, 4])
      yield draw('4 + 2 are the same two coins, only put down in the other order. That is not a new way.', [4, 2], 'bad')
      yield draw('3 + 4 is 7. Too much does not count either, because there is no change.', [3, 4], 'bad')
      yield draw('2 + 2 + 2 is the third way, and there is no fourth. Return only the number, 3.', [2, 2, 2])
    },
  },
  hidden: [
    { name: 'Nothing to pay, two values', in: { coins: [7, 3], amount: 0 }, breaks: 'Code that says that the amount 0 cannot be paid.', catches: ['Says that the amount 0 cannot be paid'] },
    { name: 'One value that fits', in: { coins: [4], amount: 8 }, breaks: 'Code that uses each value at most once.', catches: ['Uses each value at most once'] },
    { name: 'One value that does not fit', in: { coins: [5], amount: 7 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Every coin is too large', in: { coins: [7, 9], amount: 5 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Even values, odd amount', in: { coins: [2, 4, 6], amount: 7 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The first sample, values turned round', in: { coins: [4, 2, 3], amount: 6 }, breaks: 'Code that counts every order of the coins.', catches: ['Counts every order of the coins', 'Uses each value at most once'] },
    { name: 'With a 1 every amount works', in: { coins: [5, 3, 1], amount: 8 }, breaks: 'Code that counts every order of the coins, or that uses each value at most once.', catches: ['Counts every order of the coins', 'Uses each value at most once'] },
    { name: 'One coin pays it all', in: { coins: [2, 8, 7], amount: 8 }, breaks: 'Code that uses each value at most once.', catches: ['Uses each value at most once'] },
    { name: 'All six values', in: { coins: [1, 2, 3, 4, 5, 6], amount: 12 }, breaks: 'Code that counts every order of the coins, or that uses each value at most once.', catches: ['Counts every order of the coins', 'Uses each value at most once'] },
    { name: 'The largest coin and amount', in: { coins: [2500, 10000, 4000], amount: 10000 }, breaks: 'Code that uses each value at most once.', catches: ['Uses each value at most once'] },
    { name: 'Billions of ways', size: 1000, make: () => ({ coins: [1, 2, 3, 4, 5, 6], amount: 1000 }), breaks: 'Code that counts with 32 bits. Here there are more than 12 billion ways.', catches: ['how-many-of-each-value', 'Counts with 32 bits'] },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Ways that are right but too slow. “Try how many coins of each value” runs out of time here.', catches: ['how-many-of-each-value', 'Counts every order of the coins', 'Uses each value at most once', 'Counts with 32 bits'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try how many coins of each value” runs out of time here.', catches: ['how-many-of-each-value', 'Counts every order of the coins', 'Uses each value at most once', 'Counts with 32 bits'] },
  ],
  random: (r, n) => (n
    ? { coins: r.shuffle(upTo(7)).slice(0, 6).map((x) => x + 1), amount: n }
    : { coins: r.shuffle(upTo(r.pick([4, 7]))).slice(0, r.int(1, 4)).map((x) => x + 1), amount: r.int(0, 8) }),
  worst: (n) => ({ coins: upTo(6).map((i) => i + 1), amount: n }),

  approaches: [
    {
      id: 'how-many-of-each-value',
      name: 'Try how many coins of each value',
      time: 'O(A^(n − 1))', space: 'O(n)',
      cost: 'n is the number of values and A the amount. Each value but the last to be decided has up to A + 1 counts, and they multiply. With the values 1 to 6 an amount of 100 takes 208,042 calls, for only 405 different questions.',
      idea: [
        'Decide about one value after the other. For the 4s: use none, one, two and so on, as long as the amount is not passed. Each choice leaves a smaller amount, and it has to be paid with the other values.',
        'When only one value is left, there is nothing to choose any more. Either its coins come out at exactly the rest, which is one way, or they do not.',
      ],
      right: 'A way is fixed by how many coins of each value it has. The calls go through all these counts, one value per level, so each way is met on exactly one path from the top to the bottom. The order on the counter never comes into it, because the values are decided in a fixed order.',
      use: 'To see what the question is made of, and for listing the ways of a small amount. The tree shows why it gets slow: the same number twice on one level is the same question asked twice.',
      views: { calls: { type: 'tree', label: 'amount left in each call, ways below it' } },
      *steps({ coins, amount }) {
        const tree = callsFor(coins, amount), full = rowsOf(coins, amount), cells = tree.map(() => ''), kids = tree.map((c) => c.kids), notes = {}
        const done = [], dead = [], again = [], asked = new Map()
        let calls = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { calls }, calls: { cells, kids, notes, tone: { kept: [...done], gone: [...dead], ...tone } } })
        const below = (kinds, rest) => 1 + (kinds === 1 ? 0 : upTo(Math.floor(rest / coins[kinds - 1]) + 1).reduce((s, n) => s + below(kinds - 1, rest - n * coins[kinds - 1]), 0))
        function* pay(id, taken) {
          const { kinds, rest, cut } = tree[id], coin = coins[kinds - 1], values = spoken(coins.slice(0, kinds)), n = full[kinds][rest], key = `${kinds}|${rest}`, twin = asked.get(key)
          cells[id] = rest
          calls++
          if (twin === undefined) asked.set(key, id)
          else again.push(twin, id)
          const finish = () => { notes[id] = n; (n ? done : dead).push(id) }
          const now = { now: [id], ...(twin === undefined ? {} : { pair: [twin] }) }
          if (kinds === 1) {
            const way = laid([...Array(rest / coin | 0).fill(coin), ...taken])
            finish()
            const say = twin !== undefined ? `${rest} left for ${coin}s alone. The marked call on this level asked the same, but nobody kept its answer. Work it out again: ${ways(n)}${n ? `, ${way}` : ''}.`
              : n && rest ? `${rest} left, and only ${coin}s may follow. ${rest / coin === 1 ? 'One of them fits' : `${rest / coin} of them fit`} exactly. That is 1 way: ${way}.`
                : n ? `Nothing is left, so no ${coin} is needed. That is 1 way: ${way}.` : `${rest} left, and only ${coin}s may follow. They do not come out at ${rest}, so 0 ways.`
            yield draw('last', say, { ...now, ...(n && twin === undefined ? { good: [id], now: [] } : {}) })
            return
          }
          if (cut) {
            calls += below(kinds, rest) - 1
            finish()
            yield draw('choose', `${rest} left for ${values}. The ${below(kinds, rest) - 1} calls below are not drawn, there is no room. They find ${ways(n)}.`, now)
            return
          }
          const left = kids[id].map((k) => tree[k].rest), counts = left.length > 5 ? `none, or up to ${left.length - 1}` : spoken(NUMBERS.slice(0, left.length), 'or')
          yield draw('choose', `${rest} ${id ? 'left for' : 'to pay with'} ${values}. How many ${coin}s? ${left.length === 1 ? `None, a ${coin} is too much.` : `${counts[0].toUpperCase()}${counts.slice(1)}. That leaves ${left.length > 5 ? `${left[0]} down to ${left.at(-1)}` : spoken(left, 'or')}.`}`, now)
          for (const [i, kid] of kids[id].entries()) yield* pay(kid, [...Array(i).fill(coin), ...taken])
          finish()
          yield draw('sum', `${kids[id].length > 1 ? `Add up what the calls below found: ${kids[id].map((k) => notes[k]).join(' + ')} = ${n}. So there` : 'So there'} ${n === 1 ? 'is' : 'are'} ${ways(n)} to pay ${rest} with ${values}.`, { now: kids[id], good: [id] })
        }
        yield* pay(0, [])
        const repeats = [...new Set(again)]
        yield draw('end', repeats.length ? `${ways(full[coins.length][amount])}. The ${calls} calls asked only ${asked.size} different questions: the coloured pairs on one level are the same. With larger amounts nearly every call is a repeat.` : `${ways(full[coins.length][amount])}, found with ${calls} ${calls === 1 ? 'call' : 'calls'}.`, { pair: repeats, good: [0] })
        return full[coins.length][amount]
      },
      code: {
        python: `
def count_ways(coins, amount):
    def pay(kinds, rest):
        coin = coins[kinds - 1]
        if kinds == 1:
            return 1 if rest % coin == 0 else 0      #@ last
        ways = 0
        for left in range(rest, -1, -coin):          #@ choose
            ways += pay(kinds - 1, left)             #@ choose
        return ways                                  #@ sum

    return pay(len(coins), amount)                   #@ end
`,
        js: `
function countWays(coins, amount) {
  function pay(kinds, rest) {
    const coin = coins[kinds - 1];
    if (kinds === 1) return rest % coin === 0 ? 1 : 0;   //@ last
    let ways = 0;
    for (let left = rest; left >= 0; left -= coin) {     //@ choose
      ways += pay(kinds - 1, left);                      //@ choose
    }
    return ways;                                         //@ sum
  }
  return pay(coins.length, amount);                      //@ end
}
`,
        java: `
class Solution {
  static long countWays(int[] coins, int amount) {
    return pay(coins, coins.length, amount);             //@ end
  }

  static long pay(int[] coins, int kinds, int rest) {
    int coin = coins[kinds - 1];
    if (kinds == 1) return rest % coin == 0 ? 1 : 0;     //@ last
    long ways = 0;
    for (int left = rest; left >= 0; left -= coin) {     //@ choose
      ways += pay(coins, kinds - 1, left);               //@ choose
    }
    return ways;                                         //@ sum
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long pay(const vector<int>& coins, int kinds, int rest) {
  int coin = coins[kinds - 1];
  if (kinds == 1) return rest % coin == 0 ? 1 : 0;       //@ last
  long long ways = 0;
  for (int left = rest; left >= 0; left -= coin) {       //@ choose
    ways += pay(coins, kinds - 1, left);                 //@ choose
  }
  return ways;                                           //@ sum
}

long long countWays(const vector<int>& coins, int amount) {
  return pay(coins, coins.size(), amount);               //@ end
}
`,
      },
    },
    {
      id: 'table-of-values-and-amounts',
      name: 'A table: values down, amounts across',
      time: 'O(n · A)', space: 'O(n · A)', growth: false,
      cost: 'n is the number of values and A the amount. Each entry is one addition of two others: about 60,000 for the largest input, where the calls would be more than a million billion.',
      idea: [
        'Every call asked the same kind of question: in how many ways can this amount be paid with these values? So write each answer down once. A row stands for the values allowed so far, a column for an amount.',
        'For a new entry split the ways into two groups. Those without the newest value are counted in the row above. Those with it have at least one such coin. Put one aside, and what is left is a way to pay the smaller amount, still with the same values. That number stands further left in the same row.',
      ],
      right: 'A way either has no coin of the newest value or at least one. There is no third possibility and nothing belongs to both, so two entries are enough and no other can matter. Putting one coin aside makes exactly one way for the smaller amount out of each way of the second group, and putting it back leads back. So both groups have the right size.',
      use: 'When you want to understand the numbers or find the ways behind them. From the last entry you can go back: up means no more coins of this value, left means one of them.',
      views: { table: { type: 'grid', label: 'ways to pay each amount' } },
      *steps({ coins, amount }) {
        const full = rowsOf(coins, amount), n = coins.length, top = upTo(amount + 1), left = ['none', ...coins.map((c, i) => (i ? `+ ${c}` : `${c}`))]
        const rows = full.map((r) => r.map(() => ''))
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, table: { rows, top, left, tone, arrows } })
        yield draw('begin', 'Each column is an amount, each row allows one value more. An entry will say in how many ways its amount can be paid with the values of its row.', {})
        rows[0] = full[0]
        yield draw('begin', amount ? 'Without any coin the amount 0 can be paid in one way, with nothing. No other amount can be paid.' : 'Without any coin the amount 0 can be paid in one way, with nothing.', {}, { now: top.slice(1).map((a) => [0, a]), good: [[0, 0]] })
        for (let k = 1; k <= n; k++) {
          const coin = coins[k - 1], low = Math.min(coin, amount + 1)
          for (let a = 0; a < low; a++) rows[k][a] = full[k][a]
          yield draw('copy', coin > amount ? `The next value is ${coin}. That is more than every amount here, so all entries stay as they are above.` : `Now ${coin} is allowed too. A way has no ${coin}, or at least one. For amounts below ${coin} it has none, so these entries are the same as above.`, { coin }, { pair: upTo(low).map((a) => [k - 1, a]), now: upTo(low).map((a) => [k, a]) })
          for (let a = coin; a <= amount; a++) {
            const above = full[k - 1][a], same = full[k][a - coin], rest = a - coin
            rows[k][a] = full[k][a]
            const tell = (names) => `${a} without a ${coin}: ${names(above, k - 1, a)}, see above. Put one ${coin} down, and ${rest} is left: ${names(same, k, rest)}, see left. ${above} + ${same} = ${above + same}.`
            const long = tell((m, kinds, sum) => (m && m < 3 && sum ? `${ways(m)} (${payments(coins.slice(0, kinds), sum).map(laid).join(' or ')})` : ways(m)))
            yield draw('add', long.length > 165 ? tell((m) => ways(m)) : long, { coin, a }, { pair: [[k - 1, a], [k, rest]], [above + same ? 'good' : 'now']: [[k, a]] }, [[[k - 1, a], [k, a]], [[k, rest], [k, a]]])
          }
        }
        const answer = full[n][amount], coin = coins[n - 1]
        yield draw('end', `The last entry allows all values and stands for the whole amount: ${ways(answer)} to pay ${amount}.`, {}, { good: [[n, amount]] })
        if (n > 1 && coin <= amount && answer && answer < 5) {
          const all = payments(coins, amount), without = all.filter((p) => !p.includes(coin)), withIt = all.filter((p) => p.includes(coin)), tell = (list, word) => `${list.length} ${word}${list.length ? `: ${spoken(list.map(laid))}` : ''}`
          const say = `Which ones? From above, without a ${coin}, come ${tell(without, '')}. From the left, with a ${coin}, ${withIt.length === 1 ? 'comes' : 'come'} ${tell(withIt, '')}.`.replaceAll(' :', ':').replaceAll(' .', '.').replace('come 1', 'comes 1')
          if (say.length <= 165) yield draw('end', say, {}, { pair: [[n - 1, amount], [n, amount - coin]], good: [[n, amount]] }, [[[n - 1, amount], [n, amount]], [[n, amount - coin], [n, amount]]])
        }
        return answer
      },
      code: {
        python: `
def count_ways(coins, amount):
    table = [[1] + [0] * amount]                     #@ begin
    for coin in coins:
        above = table[-1]
        row = above[:coin]                           #@ copy
        for a in range(coin, amount + 1):
            row.append(above[a] + row[a - coin])     #@ add
        table.append(row)
    return table[-1][amount]                         #@ end
`,
        js: `
function countWays(coins, amount) {
  const first = new Array(amount + 1).fill(0);
  first[0] = 1;                                  //@ begin
  const table = [first];
  for (const coin of coins) {
    const above = table[table.length - 1];
    const row = above.slice(0, coin);            //@ copy
    for (let a = coin; a <= amount; a++) {
      row.push(above[a] + row[a - coin]);        //@ add
    }
    table.push(row);
  }
  return table[coins.length][amount];            //@ end
}
`,
        java: `
class Solution {
  static long countWays(int[] coins, int amount) {
    int n = coins.length;
    long[][] table = new long[n + 1][amount + 1];
    table[0][0] = 1;                             //@ begin
    for (int k = 1; k <= n; k++) {
      int coin = coins[k - 1];
      for (int a = 0; a <= amount; a++) {
        table[k][a] = table[k - 1][a];           //@ copy
        if (a >= coin) table[k][a] += table[k][a - coin];   //@ add
      }
    }
    return table[n][amount];                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countWays(const vector<int>& coins, int amount) {
  int n = coins.size();
  vector<vector<long long>> table(n + 1, vector<long long>(amount + 1, 0));
  table[0][0] = 1;                               //@ begin
  for (int k = 1; k <= n; k++) {
    int coin = coins[k - 1];
    for (int a = 0; a <= amount; a++) {
      table[k][a] = table[k - 1][a];             //@ copy
      if (a >= coin) table[k][a] += table[k][a - coin];   //@ add
    }
  }
  return table[n][amount];                       //@ end
}
`,
      },
    },
    {
      id: 'one-row-value-after-value',
      name: 'One row, value after value from the left',
      time: 'O(n · A)', space: 'O(A)', growth: false,
      cost: 'n is the number of values and A the amount. The same additions as in the table, but only A + 1 numbers are kept.',
      idea: [
        'An entry of the table needs the one above, which is the old number in the same place, and one further left in its own row. So a single row is enough: go through it from left to right and add.',
        'The values stand outside, the amounts inside. The whole row is finished for one value before the next one begins.',
      ],
      right: 'When it is the turn of `a`, the entry `a - coin` further left was already changed for this value. That is what we want here, because the coin may come again. The entry `a` itself still holds the ways without it. And since the values take their turns one after the other, each way is built in one order only: first its 3s, then its 2s, then its 4s. So 2 + 4 is counted, 4 + 2 is not.',
      use: 'The usual answer: two loops and one line. If each coin could be used only once, the same line would run from right to left.',
      views: { coins: { type: 'set', label: 'values' }, ways: { type: 'row', label: 'ways to pay each amount' } },
      *steps({ coins, amount }) {
        const count = upTo(amount + 1).map((a) => (a ? 0 : 1)), had = []
        const draw = (at, say, vars, tone = {}, coin) => ({ at, say, vars, coins: { cells: coins, tone: { kept: [...had], now: coin ? [coin] : [] } }, ways: { cells: count, tone } })
        yield draw('begin', 'An entry says in how many ways its amount can be paid with the values used so far. None yet: 0 is paid in one way, with nothing.', {}, { good: [0] })
        for (const coin of coins) {
          yield draw('value', coin > amount ? `Next value: ${coin}. It is more than the amount, so nothing changes.` : `Next value: ${coin}. From left to right each amount from ${coin} on also gets the ways of the amount that is ${coin} smaller.`, { coin }, { now: upTo(amount + 1).slice(coin), gone: upTo(Math.min(coin, amount + 1)) }, coin)
          const before = [...count]
          for (let a = coin; a <= amount; a++) {
            const from = a - coin, more = count[from], old = count[a], twice = more > before[from]
            count[a] += more
            yield draw('add', !more ? `${a}: one ${coin} would leave ${from}, and that cannot be paid. It stays at ${old}.`
              : twice ? `${a}: ${ways(old)} without a ${coin}. One ${coin} leaves ${from}, and that entry already counts ways with a ${coin}. So a second ${coin} is possible: ${old} + ${more} = ${old + more}.`
                : `${a}: ${ways(old)} without a ${coin}. One ${coin} leaves ${from}, which can be paid in ${ways(more)}. ${old} + ${more} = ${old + more}.`, { coin, a }, { kept: upTo(a).slice(coin), pair: [from], [more ? 'good' : 'now']: [a] }, coin)
          }
          had.push(coin)
        }
        yield draw('end', `Every value had its turn. The last entry says that ${amount} can be paid in ${ways(count[amount])}.`, {}, { good: [amount] })
        return count[amount]
      },
      code: {
        python: `
def count_ways(coins, amount):
    ways = [1] + [0] * amount                #@ begin
    for coin in coins:                       #@ value
        for a in range(coin, amount + 1):
            ways[a] += ways[a - coin]        #@ add
    return ways[amount]                      #@ end
`,
        js: `
function countWays(coins, amount) {
  const ways = new Array(amount + 1).fill(0);
  ways[0] = 1;                               //@ begin
  for (const coin of coins) {                //@ value
    for (let a = coin; a <= amount; a++) {
      ways[a] += ways[a - coin];             //@ add
    }
  }
  return ways[amount];                       //@ end
}
`,
        java: `
class Solution {
  static long countWays(int[] coins, int amount) {
    long[] ways = new long[amount + 1];
    ways[0] = 1;                             //@ begin
    for (int coin : coins) {                 //@ value
      for (int a = coin; a <= amount; a++) {
        ways[a] += ways[a - coin];           //@ add
      }
    }
    return ways[amount];                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countWays(const vector<int>& coins, int amount) {
  vector<long long> ways(amount + 1, 0);
  ways[0] = 1;                               //@ begin
  for (int coin : coins) {                   //@ value
    for (int a = coin; a <= amount; a++) {
      ways[a] += ways[a - coin];             //@ add
    }
  }
  return ways[amount];                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts every order of the coins',
      js: `
function countWays(coins, amount) {
  const ways = new Array(amount + 1).fill(0);
  ways[0] = 1;
  for (let a = 1; a <= amount; a++) {
    for (const coin of coins) if (coin <= a) ways[a] += ways[a - coin];
  }
  return ways[amount];
}
`,
    },
    {
      name: 'Uses each value at most once',
      js: `
function countWays(coins, amount) {
  const ways = new Array(amount + 1).fill(0);
  ways[0] = 1;
  for (const coin of coins) {
    for (let a = amount; a >= coin; a--) ways[a] += ways[a - coin];
  }
  return ways[amount];
}
`,
    },
    {
      name: 'Says that the amount 0 cannot be paid',
      why: 'Only the amount 0 shows it, and with nothing to pay all values are the same question.',
      js: `
function countWays(coins, amount) {
  if (amount === 0) return 0;
  const ways = new Array(amount + 1).fill(0);
  ways[0] = 1;
  for (const coin of coins) {
    for (let a = coin; a <= amount; a++) ways[a] += ways[a - coin];
  }
  return ways[amount];
}
`,
    },
    {
      name: 'Counts with 32 bits',
      js: `
function countWays(coins, amount) {
  const ways = new Int32Array(amount + 1);
  ways[0] = 1;
  for (const coin of coins) {
    for (let a = coin; a <= amount; a++) ways[a] += ways[a - coin];
  }
  return ways[amount];
}
`,
    },
  ],
  mistakes: [
    { title: 'Swapping the two loops', text: 'With the amounts outside and the values inside, every amount asks each value to be the last coin. Then 1 + 2 and 2 + 1 are both counted, and 3 gets three ways instead of two.', wrong: 'Counts every order of the coins', shows: { coins: [1, 2], amount: 3 } },
    { title: 'Going from right to left', text: 'Then the entry further left has not seen this value yet, and no coin can follow another one of its kind. That is right for things that exist only once, but here 2 + 2 is allowed.', wrong: 'Uses each value at most once', shows: { coins: [2], amount: 4 } },
    { title: 'Letting 0 have no way', text: 'If the row begins with a 0, nothing can ever be added to anything, and all answers are 0. Paying nothing is one way, and every other way grows out of it.', wrong: 'Says that the amount 0 cannot be paid', shows: { coins: [4, 1], amount: 0 } },
    { title: 'Forgetting how fast the ways grow', text: 'The amounts are small, their ways are not. With the values 1 to 6 the number no longer fits into 32 bits long before the amount reaches 2,000. Use `long` in Java and `long long` in C++.' },
  ],
  questions: [
    { q: 'What if 2 + 4 and 4 + 2 should count as two ways?', a: 'Then swap the loops: the amounts outside, the values inside. Each amount then adds up the ways for every possible last coin, and that counts orders. Climbing stairs with steps of one or two is this other question.' },
    { q: 'Why does the order of the values in the list not matter?', a: 'Because a way is only a count for each value. If the 4s take their turn before the 2s, the entries in between are different, but the last row is the same.' },
    { q: 'How do I get the ways themselves, not only their number?', a: 'Go back from the last entry of the table. Up means that no more coins of this value are used, left means one more of them. Follow both whenever both are larger than 0. Every path that ends at the amount 0 is one way.' },
    { q: 'What if there are only a few coins of each value?', a: 'Then the entry on the left counts too much, namely the ways that would need one coin too many. With at most k coins of a value, subtract the entry of the row above that lies k + 1 coins to the left.' },
    { q: 'What do I do if the number of ways gets too large?', a: 'Many tasks then ask for the remainder after dividing by some prime number. Only additions are used here, so you can take the remainder after each of them and nothing else changes.' },
  ],
  related: ['pay-with-the-fewest-coins', 'ways-to-climb-the-stairs', 'numbers-that-add-up-to-a-target', 'ways-through-a-grid'],
}
