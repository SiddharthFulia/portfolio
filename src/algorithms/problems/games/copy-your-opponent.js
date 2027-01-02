const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const circle = (n) => upTo(n).map((i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return [1.45 * Math.cos(a), Math.sin(a)] })
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`
// The coins that are left, clockwise from the gap on
const restOf = (coins, taken) => upTo(coins - taken.length).map((i) => ((taken.at(-1) + i) % coins) + 1)
// The ring without the coins that are gone. Only coins that still lie side by side are joined.
function ring(coins, gone, tone = {}) {
  const pairs = coins < 2 ? [] : coins === 2 ? [[0, 1]] : upTo(coins).map((i) => [i, (i + 1) % coins])
  return { nodes: upTo(coins).map((i) => `${i + 1}`), edges: pairs.filter(([a, b]) => !gone.includes(a + 1) && !gone.includes(b + 1)), pos: circle(coins), tone: { gone: gone.map((c) => c - 1), ...Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((c) => c - 1)])) } }
}

export default {
  rank: 23002,
  title: 'Copy your opponent',
  known: ['Symmetry strategy'],
  also: ['mirror strategy', 'coins in a ring', 'circular kayles', 'take one or two neighbouring coins', 'tweedledum and tweedledee'],
  level: 'easy',
  parts: { games: 'first-moves' },
  tags: ['game theory', 'maths', 'remainders'],
  topics: [],
  about: 'Two players take one coin or two neighbours out of a ring. The other one has begun. With which reply is the last coin yours?',

  task: [
    'Some `coins` lie in a ring, numbered clockwise from 1, so the last one lies beside coin 1. Two players take turns. In a turn you take one coin, or two that lie side by side. Nothing is pushed together: a gap stays a gap, and the coins on its two sides are no neighbours. Whoever takes the last coin wins.',
    'The other player has begun and took the coins `taken`, one or two numbers in clockwise order. Return the coins you take now, clockwise too, so that the last coin is yours whatever happens. If several moves do that, return the one that leaves two rows of the same length, which may both be empty. If no coin is left for you, return an empty list.',
  ],
  call: {
    name: 'reply',
    takes: {
      coins: { type: 'long', label: 'Coins in the ring', min: 1, max: 1000000000000000, most: 12 },
      taken: { type: 'long[]', label: 'Taken by the other one', min: 1, max: 1000000000000000, least: 1, upTo: 2, most: 2 },
    },
    gives: 'long[]',
    valid: ({ coins, taken }) => (taken.some((c) => c > coins) ? 'There is no coin with such a large number.' : taken.length === 2 && (coins < 2 || taken[1] !== (taken[0] % coins) + 1) ? 'Two coins have to lie side by side, in clockwise order.' : undefined),
  },
  examples: [
    { in: { coins: 9, taken: [8] }, out: [3, 4], why: 'The coins 9, 1 and 2 lie on one side then, and 5, 6 and 7 on the other. Whatever the other one takes on one side, you take the same on the other side.' },
    { in: { coins: 6, taken: [1] }, out: [4], why: 'Five coins are left, and coin 4 is the middle one. It leaves 2 and 3 on one side, 5 and 6 on the other.' },
    { in: { coins: 2, taken: [1, 2] }, out: [], why: 'The other one has taken both coins at once and won.' },
  ],
  limits: [
    { is: '1 to 1,000,000,000,000,000 coins', so: 'Nobody can write down a list of that many coins. The numbers fit into 64 bits.' },
    { is: '1 or 2 coins in `taken`', so: 'In a ring of up to two coins the other one may have taken everything already.' },
  ],
  hints: [
    'After the first move the ring has a gap. What shape do the other coins have now?',
    'Suppose two rows of the same length lie there and it is the other one’s turn. How do you answer each move?',
    'Count how many coins are left, and walk clockwise from the gap to the middle. What happens to the numbers behind the last coin?',
  ],
  asks: {
    views: { ring: { type: 'graph', label: 'coins in a ring' } },
    *steps({ coins, taken }) {
      const draw = (say, gone, tone) => ({ say, ring: ring(coins, gone, tone) })
      yield draw('Nine coins lie in a ring. In a turn you take one of them, or two neighbours.', [])
      yield draw('The other player begins and takes coin 8.', taken, {})
      yield draw('Taking 7 and 9 together is not allowed. There is a gap between them now, so they are no neighbours.', taken, { bad: [7, 9] })
      yield draw('Coin 9 and coin 1 do lie side by side. You may take both, but that would not be the best move.', taken, { now: [9, 1] })
      yield draw('We look for a move after which the last coin is yours for sure. Here it is 3 and 4.', taken, { good: [3, 4] })
    },
  },
  hidden: [
    { name: 'A ring of one coin', in: { coins: 1, taken: [1] }, breaks: 'Naming a coin although none is left. The game was over after the first move.', catches: ['Answers although nothing is left'] },
    { name: 'Both coins are gone', in: { coins: 2, taken: [2, 1] }, breaks: 'The same with two coins, taken the other way round. That is clockwise as well: after coin 2 comes coin 1.', catches: ['Answers although nothing is left'] },
    { name: 'Your two coins lie around the seam', in: { coins: 9, taken: [5] }, breaks: 'Adding 1 for the second coin. Behind coin 9 there is no coin 10, it goes on with coin 1.', catches: ['Adds 1 to the last coin of the ring'] },
    { name: 'The gap lies across the seam', in: { coins: 10, taken: [10, 1] }, breaks: 'Walking on from the first of the two coins that are gone. What is left begins behind the second one.', catches: ['Walks on from the first of two coins'] },
    { name: 'Two are gone and five are left', in: { coins: 7, taken: [2, 3] }, breaks: 'Taking two because the other one took two. Five coins have a single one in the middle.', catches: ['Takes as many coins as the other one'] },
    { name: 'One is gone and six are left', in: { coins: 7, taken: [3] }, breaks: 'Walking past the left one of the two middle coins. That leaves three coins on one side and one on the other.', catches: ['Walks one coin too far'] },
    { name: 'Only two are left', in: { coins: 3, taken: [2] }, breaks: 'Leaving one of the last two coins to the other player. They lie side by side, across the seam.', catches: ['Takes as many coins as the other one', 'Adds 1 to the last coin of the ring'] },
    { name: 'A large ring, somewhere', size: 200001, make: (r, n) => { const at = r.int(1, n); return { coins: n, taken: [at, (at % n) + 1] } }, breaks: 'Answering two with two, in a ring that nobody can draw any more. The rest is odd here.', catches: ['Takes as many coins as the other one'] },
    { name: 'The seam once more, far out', size: 999999999999999, make: (r, n) => { const coins = n - 1 + (n % 2); return { coins, taken: [(coins + 1) / 2] } }, want: ({ coins }) => [coins, 1], breaks: 'Adding 1 to the very last coin of a huge ring. Its neighbour is coin 1.', catches: ['lay-out-the-rest', 'Adds 1 to the last coin of the ring'] },
    { name: 'As many coins as allowed', size: 1000000000000000, make: (r, n) => ({ coins: n, taken: [n] }), want: ({ coins }) => [coins / 2], breaks: 'Writing down all coins that are left. There are a million times a billion of them.', catches: ['lay-out-the-rest'] },
    { name: 'The middle lies far behind the seam', size: 999999999999999, make: (r, n) => ({ coins: n, taken: [n - 2, n - 1] }), want: ({ coins }) => [(coins - 3) / 2], breaks: 'Numbers that run on behind the last coin instead of beginning again at 1.', catches: ['lay-out-the-rest', 'Goes on counting behind the last coin', 'Takes as many coins as the other one'] },
  ],
  random: (r, n = r.int(1, 10)) => { const at = r.int(1, n); return { coins: n, taken: n > 1 && r.chance(0.5) ? [at, (at % n) + 1] : [at] } },
  worst: (n) => ({ coins: n, taken: [n] }),

  approaches: [
    {
      id: 'lay-out-the-rest',
      name: 'Lay the rest out in a row',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each coin that is left is written down once. That is fine for a few million coins, but not for a million times a billion.',
      idea: [
        'The first move opens the ring. Write down the coins that are left in the order in which you meet them: begin behind the gap and go clockwise, from the last coin on to coin 1.',
        'Now it is an ordinary row. Take its middle: one coin if their number is odd, the two in the middle if it is even. So two rows of the same length remain.',
      ],
      right: 'From now on copy. Say the other one takes the second coin of one row, then you take the second coin of the other row. Nobody can take coins of both rows at once, because the gap in the middle keeps them apart. So your copy is always still there. After each of your moves both rows look alike, and whenever the other one finds a coin, you find one too. You never get stuck first, so the last coin is yours.',
      use: 'To see what is going on, and as long as the coins fit into a list.',
      views: { ring: { type: 'graph', label: 'coins in a ring' }, rest: { type: 'row', label: 'what is left, from the gap on', index: false } },
      *steps({ coins, taken }) {
        const rest = restOf(coins, taken), n = rest.length, draw = (at, say, vars, cells, tone = {}, marks = {}) => ({ at, say, vars, ring: ring(coins, taken, tone), rest: { cells, tone: marks } })
        yield draw('begin', `The other one took ${spoken(taken)}. ${n ? 'The ring is open there, so the other coins are a row now.' : 'Nothing is left.'}`, {}, [])
        if (!n) {
          yield draw('none', 'There is no coin for you to take. Return an empty list.', {}, [])
          return []
        }
        yield draw('walk', `Go clockwise from behind the gap${rest.includes(1) && rest[0] !== 1 ? `, and after coin ${coins} on to coin 1` : ''}. That makes a row of ${count(n, 'coin')}.`, {}, rest, { now: [rest[0]] }, { now: [0] })
        if (n > 2) yield draw([], 'Taking coins from the end of the row does not help. It stays one row, and then the other one can cut it in the middle and copy you.', {}, rest, { bad: [rest[0]] }, { bad: [0] })
        const left = Math.floor((n - 1) / 2), size = n % 2 ? 1 : 2, mine = rest.slice(left, left + size), pair = rest.slice(0, left), kept = rest.slice(left + size)
        yield draw('middle', `${n} is ${n % 2 ? 'odd, so one coin stands' : 'even, so two coins stand'} in the middle. left = ${left} ${left === 1 ? 'coin stays' : 'coins stay'} before ${size === 1 ? 'it' : 'them'}, and as many behind.`, { left, size }, rest, { pair, kept, good: mine }, { pair: upTo(left), kept: upTo(left).map((i) => left + size + i), good: upTo(size).map((i) => left + i) })
        yield draw('end', `Take ${spoken(mine)}. ${left ? 'Two equal rows remain, and from now on you can copy every move.' : 'That was the last one, and you have won.'}`, { left, size }, rest, { good: mine, pair, kept }, { good: upTo(size).map((i) => left + i), pair: upTo(left), kept: upTo(left).map((i) => left + size + i) })
        return mine
      },
      code: {
        python: `
def reply(coins, taken):
    last = taken[-1]                                 #@ begin
    rest = []                                        #@ begin
    for i in range(coins - len(taken)):
        rest.append((last + i) % coins + 1)          #@ walk
    if not rest:
        return []                                    #@ none
    left = (len(rest) - 1) // 2                      #@ middle
    size = 1 if len(rest) % 2 == 1 else 2            #@ middle
    return rest[left:left + size]                    #@ end
`,
        js: `
function reply(coins, taken) {
  const last = taken[taken.length - 1];              //@ begin
  const rest = [];                                   //@ begin
  for (let i = 0; i < coins - taken.length; i++) {
    rest.push((last + i) % coins + 1);               //@ walk
  }
  if (rest.length === 0) return [];                  //@ none
  const left = Math.floor((rest.length - 1) / 2);    //@ middle
  const size = rest.length % 2 === 1 ? 1 : 2;        //@ middle
  return rest.slice(left, left + size);              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] reply(long coins, long[] taken) {
    long last = taken[taken.length - 1];             //@ begin
    List<Long> rest = new ArrayList<>();             //@ begin
    for (long i = 0; i < coins - taken.length; i++) {
      rest.add((last + i) % coins + 1);              //@ walk
    }
    if (rest.isEmpty()) return new long[0];          //@ none
    int left = (rest.size() - 1) / 2;                //@ middle
    int size = rest.size() % 2 == 1 ? 1 : 2;         //@ middle
    long[] mine = new long[size];                    //@ end
    for (int i = 0; i < size; i++) mine[i] = rest.get(left + i);   //@ end
    return mine;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> reply(long long coins, const vector<long long>& taken) {
  long long last = taken.back();                     //@ begin
  vector<long long> rest;                            //@ begin
  for (long long i = 0; i < coins - (long long)taken.size(); i++) {
    rest.push_back((last + i) % coins + 1);          //@ walk
  }
  if (rest.empty()) return {};                       //@ none
  int left = (rest.size() - 1) / 2;                  //@ middle
  int size = rest.size() % 2 == 1 ? 1 : 2;           //@ middle
  return vector<long long>(rest.begin() + left, rest.begin() + left + size);   //@ end
}
`,
      },
    },
    {
      id: 'work-out-the-middle',
      name: 'Work out the number of the middle coin',
      time: 'O(1)', space: 'O(1)',
      cost: 'A subtraction, a division and a remainder, for three coins as for a million times a billion.',
      idea: [
        'Nobody has to write the row down to know its middle. With `rest` coins left, skip the first (rest − 1) / 2 of them, rounded down. The next one is yours.',
        'The row begins behind the last coin that was taken, so add the skipped ones to its number. The numbers run in a ring: a remainder by `coins` brings a number that has become too large back to the beginning.',
        'If `rest` is even, take the coin after it as well. That one may be coin 1 again.',
      ],
      right: 'Coin c is followed by c mod coins + 1, which is c + 1 or, behind the last coin, 1. Going on by s coins is the same with c + s − 1 in place of c. Before the middle lie (rest − 1) / 2 coins, rounded down, and behind it the same number. So the two rows are equal, and a player who leaves two equal rows can copy every move to the end.',
      use: 'In the real game. The same step with a remainder works for clocks, weekdays and everything else that runs in a circle.',
      views: { ring: { type: 'graph', label: 'coins in a ring' } },
      *steps({ coins, taken }) {
        const row = restOf(coins, taken), rest = row.length, last = taken.at(-1)
        const draw = (at, say, vars, gone, tone = {}) => ({ at, say, vars, ring: ring(coins, gone, tone) })
        yield draw('rest', `The other one took ${spoken(taken)}. ${rest === 1 ? '1 coin is' : `${rest} coins are`} left.`, { rest }, taken, rest ? { now: [row[0]] } : {})
        if (!rest) {
          yield draw('none', 'There is nothing to take. Return an empty list.', { rest }, taken)
          return []
        }
        const skip = Math.floor((rest - 1) / 2), first = row[skip], mine = rest % 2 ? [first] : [first, (first % coins) + 1]
        const a = row.slice(0, skip), b = row.slice(skip + mine.length)
        yield draw('first', `Before the middle ${skip === 1 ? 'lies' : 'lie'} (${rest} − 1) / 2 ${rest % 2 ? '' : 'rounded down '}= ${count(skip, 'coin')}. Behind ${skip === 1 ? 'it' : 'them'} comes (${last} + ${skip}) mod ${coins} + 1 = ${first}.`, { rest, first }, taken, { pair: a, good: [first] })
        yield draw(rest % 2 ? 'one' : 'two', rest % 2 ? `${rest} is odd, so your move is coin ${first} alone${skip ? `, with ${count(skip, 'coin')} on each side.` : ', and nothing is left.'}` : `${rest} is even, so take the next one too. Your move is ${first} and ${mine[1]}${skip ? `, with ${count(skip, 'coin')} on each side.` : ', and nothing is left.'}`, { rest, first }, taken, { pair: a, good: mine, kept: b })
        const gone = [...taken, ...mine]
        // A game against somebody who begins with the second coin of the first row
        for (const [n, i] of (skip > 1 ? [1, 0, ...upTo(skip).slice(2)] : upTo(skip)).entries()) {
          yield draw([], n ? `Next comes ${a[i]}. Its copy is ${b[i]}${n === skip - 1 ? ', and that is the last coin of the game.' : '.'}` : `Say the other one takes ${a[i]}. You take ${b[i]}, the coin at the same place in the other row${skip === 1 ? ', and that is the last one' : ''}.`, { rest, first }, [...gone], { now: [a[i]], good: [b[i]] })
          gone.push(a[i], b[i])
        }
        return mine
      },
      code: {
        python: `
def reply(coins, taken):
    rest = coins - len(taken)                        #@ rest
    if rest == 0:
        return []                                    #@ none
    first = (taken[-1] + (rest - 1) // 2) % coins + 1   #@ first
    if rest % 2 == 1:
        return [first]                               #@ one
    return [first, first % coins + 1]                #@ two
`,
        js: `
function reply(coins, taken) {
  const rest = coins - taken.length;                 //@ rest
  if (rest === 0) return [];                         //@ none
  const last = taken[taken.length - 1];
  const first = (last + Math.floor((rest - 1) / 2)) % coins + 1;   //@ first
  if (rest % 2 === 1) return [first];                //@ one
  return [first, first % coins + 1];                 //@ two
}
`,
        java: `
class Solution {
  static long[] reply(long coins, long[] taken) {
    long rest = coins - taken.length;                //@ rest
    if (rest == 0) return new long[0];               //@ none
    long last = taken[taken.length - 1];
    long first = (last + (rest - 1) / 2) % coins + 1;       //@ first
    if (rest % 2 == 1) return new long[] {first};    //@ one
    return new long[] {first, first % coins + 1};    //@ two
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> reply(long long coins, const vector<long long>& taken) {
  long long rest = coins - (long long)taken.size();  //@ rest
  if (rest == 0) return {};                          //@ none
  long long first = (taken.back() + (rest - 1) / 2) % coins + 1;   //@ first
  if (rest % 2 == 1) return {first};                 //@ one
  return {first, first % coins + 1};                 //@ two
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes as many coins as the other one',
      js: `
function reply(coins, taken) {
  const rest = coins - taken.length, size = Math.min(taken.length, rest);
  if (rest === 0) return [];
  const first = (taken[taken.length - 1] + Math.floor((rest - size) / 2)) % coins + 1;
  return size === 1 ? [first] : [first, first % coins + 1];
}
`,
    },
    {
      name: 'Goes on counting behind the last coin',
      js: `
function reply(coins, taken) {
  const rest = coins - taken.length;
  if (rest === 0) return [];
  const first = taken[taken.length - 1] + Math.floor((rest - 1) / 2) + 1;
  return rest % 2 === 1 ? [first] : [first, first + 1];
}
`,
    },
    {
      name: 'Walks one coin too far',
      js: `
function reply(coins, taken) {
  const rest = coins - taken.length;
  if (rest === 0) return [];
  const first = (taken[taken.length - 1] + Math.floor(rest / 2)) % coins + 1;
  return rest % 2 === 1 ? [first] : [first, first % coins + 1];
}
`,
    },
    {
      name: 'Adds 1 to the last coin of the ring',
      js: `
function reply(coins, taken) {
  const rest = coins - taken.length;
  if (rest === 0) return [];
  const first = (taken[taken.length - 1] + Math.floor((rest - 1) / 2)) % coins + 1;
  return rest % 2 === 1 ? [first] : [first, first + 1];
}
`,
    },
    {
      name: 'Walks on from the first of two coins',
      js: `
function reply(coins, taken) {
  const rest = coins - taken.length;
  if (rest === 0) return [];
  const first = (taken[0] + Math.floor((rest - 1) / 2)) % coins + 1;
  return rest % 2 === 1 ? [first] : [first, first % coins + 1];
}
`,
    },
    {
      name: 'Answers although nothing is left',
      js: `
function reply(coins, taken) {
  const rest = coins - taken.length;
  const first = (taken[taken.length - 1] + Math.max(0, Math.floor((rest - 1) / 2))) % coins + 1;
  return rest % 2 === 1 ? [first] : [first, first % coins + 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Copying the first move', text: 'You cannot answer the first move by taking just as much on the far side. If two out of 7 are gone, five are left, and whoever takes two of these five cannot leave equal rows. First make the rows equal, with one coin or two as needed. Copying begins after that.', wrong: 'Takes as many coins as the other one', shows: { coins: 7, taken: [2, 3] } },
    { title: 'Running past the end of the ring', text: 'In a ring of 9 coins the one behind coin 9 is coin 1. Every number you work out needs the remainder, also the second of your two coins.', wrong: 'Adds 1 to the last coin of the ring', shows: { coins: 9, taken: [5] } },
    { title: 'Taking the later one of two middle coins', text: 'Six coins have two in the middle, the third and the fourth. Half of 6 is 3, so somebody who skips three coins begins with the fourth and leaves rows of three and one.', wrong: 'Walks one coin too far', shows: { coins: 7, taken: [3] } },
    { title: 'Forgetting that the game can be over', text: 'With one or two coins the first player can take them all. Then there is no middle, and a formula names a coin that is gone.', wrong: 'Answers although nothing is left', shows: { coins: 1, taken: [1] } },
  ],
  questions: [
    { q: 'Who wins this game?', a: 'With one or two coins the player who begins, by taking all of them. From three coins on always the other one, because after any first move a single row is left, and a single row can be cut into two equal ones.' },
    { q: 'And if the coins lie in a row from the start?', a: 'Then the first player cuts the row in the middle and copies from there on. So in a row the one who begins wins, with any number of coins.' },
    { q: 'When does copying fail?', a: 'When a move of the other player can spoil its own copy. If the two halves touched each other, somebody could take one coin from each half at once, and nothing would be left to copy. That is why the gap in the middle matters.' },
    { q: 'Can the other one take something that makes my copy impossible?', a: 'No. Before the move both rows look alike, so what goes from one row still lies in the other one. You take that, and both look alike again.' },
    { q: 'What is the rule for other numbers of coins per move?', a: 'If up to three neighbours may be taken, the idea stays the same: cut out a middle that leaves equal rows, and copy. It only needs a move that fits both an odd and an even number of coins.' },
  ],
  related: ['knock-down-one-or-two-pins', 'take-one-to-k-stones', 'break-the-bar-of-chocolate', 'two-piles'],
}
