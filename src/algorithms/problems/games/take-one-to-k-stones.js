const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const shells = (n) => (n === 1 ? '1 shell' : `${n} shells`)
const moves = (k) => (k === 1 ? '1' : k === 2 ? '1 or 2' : `1 to ${k}`)

// The tree of all moves the first approach looks at. A node is the number of shells that are left.
function tryAll(n, k) {
  const cells = [], kids = [], won = [], above = []
  let leaves = 0
  const open = (left, parent) => {
    const id = cells.push(left) - 1
    kids.push([]); above.push(parent)
    if (parent !== null) kids[parent].push(id)
    won[id] = false
    for (let take = 1; take <= Math.min(k, left); take++) if (!won[open(left - take, id)]) { won[id] = true; break }
    if (!kids[id].length) leaves++
    return id
  }
  open(n, null)
  return { cells, kids, won, above, leaves }
}

export default {
  rank: 366,
  title: 'Take one to k stones',
  known: ['Bash game'],
  also: ['subtraction game', 'take-away game', 'nim with one pile', 'nim game', 'last stone wins'],
  level: 'easy',
  tags: ['game theory', 'dynamic programming', 'remainders', 'recursion'],
  topics: [],
  about: 'Two players take 1 to k stones from a pile in turn. Can the first one make sure to get the last stone?',

  task: [
    'Two lighthouse keepers play for the night shift. On the table lie `n` shells. They take turns, and whoever is to move takes at least 1 and at most `k` shells away. The one who takes the last shell may sleep, the other one keeps watch.',
    'Both know the game well and never make a mistake. Return true if the one who begins gets the last shell, otherwise false.',
  ],
  call: {
    name: 'firstWins',
    takes: {
      n: { type: 'int', label: 'Shells', min: 1, max: 1000000, most: 8 },
      k: { type: 'int', label: 'At most in one move', min: 1, max: 1000, most: 4 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { n: 5, k: 2 }, out: true, why: 'The first takes 2 and leaves 3. If the second takes 1, the first takes 2. If the second takes 2, the first takes 1. Either way the last shell goes to the first.' },
    { in: { n: 8, k: 3 }, out: false, why: 'Whatever the first takes, the second can take so many that 4 are left, and after that the same once more.' },
    { in: { n: 6, k: 3 }, out: true, why: 'The first takes 2. Then the second faces 4 shells and cannot take them all.' },
  ],
  limits: [
    { is: '1 to 1,000,000 shells', so: 'Playing through all games is out of the question: with k = 3 every four more shells make the work about seven times as large.' },
    { is: 'k from 1 to 1,000', so: 'With k = 1 nobody has a choice. With k at least n the first takes everything at once.' },
  ],
  hints: [
    'With at most k shells left you take them all and win. What about k + 1 shells?',
    'If you can leave a pile on which the other one is bound to lose, you win. When can you not do that?',
    'Write down for k = 3 which piles from 0 to 12 are bad for the one who has to move. How far apart are they?',
  ],
  asks: {
    views: { pile: { type: 'row', label: 'shells on the table', index: false } },
    *steps({ n }) {
      const draw = (say, tone = {}) => ({ say, pile: { cells: upTo(n).map((i) => i + 1), tone } })
      yield draw('Five shells, and in each move 1 or 2 may be taken. The two players take turns.')
      yield draw('Taking three at once is not allowed, and neither is taking none.', { bad: [2, 3, 4] })
      yield draw('Say the first takes 1. Then the second takes 2, for example, and 2 are left.', { gone: [2, 3, 4] })
      yield draw('Now the first takes both. Whoever takes the last shell wins, so here it was the first.', { good: [0, 1], gone: [2, 3, 4] })
      yield draw('But that was a mistake of the second. We ask what happens if both always choose the best move.')
      yield draw('With 5 shells the first can win against every defence. So the answer is true.', { good: [4] })
    },
  },
  cases: [
    { name: 'A single shell', in: { n: 1, k: 1 } },
    { name: 'Only one at a time, even', in: { n: 6, k: 1 } },
    { name: 'Only one at a time, odd', in: { n: 7, k: 1 } },
    { name: 'All in one move', in: { n: 12, k: 12 } },
    { name: 'One more than allowed', in: { n: 13, k: 12 } },
    { name: 'Two rounds and one shell', in: { n: 11, k: 4 } },
    { name: 'Three full rounds', in: { n: 18, k: 5 } },
    { name: 'k much larger than n', in: { n: 3, k: 1000 } },
  ],
  large: [1000000],
  random: (r, n) => (n ? { n: r.int(Math.ceil(n * 0.9), n), k: r.int(2, 9) } : { n: r.int(1, 8), k: r.int(1, 4) }),
  worst: (n) => ({ n: n - (n % 4), k: 3 }),

  approaches: [
    {
      id: 'try-every-move',
      name: 'Try every move to the end',
      time: 'O(kⁿ)', space: 'O(n)',
      cost: 'Up to k moves at each turn, and a game has up to n turns. For 5 shells with k = 2 the tree has 16 places, for 20 shells with k = 3 it has 39,215.',
      idea: [
        'First two words. A pile is **lost** if the one who has to move loses against good play, and won if they can force the win. An empty pile is lost: the other one has just taken the last shell.',
        'For any other pile try all moves. If one of them leaves a lost pile to the other, this pile is won. If every move leaves a won pile, it is lost.',
        'Whether the pile behind a move is won or lost is found in the same way, with fewer shells. At 0 it ends.',
      ],
      right: 'Each move makes the pile smaller, so all questions end at 0 shells, where the answer is known. From there the rule gives the right mark for each pile: with one move to a lost pile you win, and if there is none, the other one wins after each of your moves.',
      use: 'To understand the game, and for piles of up to about 20. The same pile is worked out again and again.',
      views: { tree: { type: 'tree', label: 'shells left: green is won, red is lost' } },
      *steps({ n, k }) {
        const { cells, kids, won, above, leaves } = tryAll(n, k), done = [], seen = new Set()
        const wayTo = (id) => { const way = []; for (let x = id; x !== null; x = above[x]) way.unshift(x); return way }
        const draw = (at, say, id, focus = true) => {
          const way = wayTo(id), shown = leaves > 8 ? kids.map((list, x) => (x === id || x === above[id] ? list : list.filter((c) => way.includes(c)))) : kids
          const see = (ids) => ids.filter((x) => !x || shown.some((list) => list.includes(x)))
          return { at, say, vars: { left: cells[id] }, tree: { cells, kids: shown, tone: { good: see(done.filter((x) => won[x])), bad: see(done.filter((x) => !won[x])), now: focus ? way.filter((x) => !done.includes(x)) : [] } } }
        }
        yield draw('begin', `Is a pile of ${n} won or lost for the one who has to move? left is how many shells are there. Try all moves, 1 first.`, 0)
        function* visit(id, first) {
          const left = cells[id], again = seen.has(left)
          if (id && kids[id].length && first) yield draw('move', `Take 1, and ${left} ${left === 1 ? 'is' : 'are'} left. Now it is the other's turn, with the same question for ${left}.`, id)
          if (again) {
            const all = [id]
            for (const x of all) all.push(...kids[x])
            done.push(...all)
            if (left) yield draw(['move', won[id] ? 'won' : 'lost'], `${left} left once more. We know that it is ${won[id] ? 'won' : 'lost'}, but the program does not remember it and plays through ${all.length} places again.`, id)
            return
          }
          for (const [i, kid] of kids[id].entries()) yield* visit(kid, first && !i)
          done.push(id)
          seen.add(left)
          if (!left) {
            yield draw('empty', 'Nothing is left. The one to move has lost, because the other took the last shell. So 0 is lost.', id)
            return
          }
          const take = kids[id].length, to = kids[id].map((x) => cells[x])
          yield draw(won[id] ? 'won' : 'lost', won[id]
            ? `${left} left: take ${take} and leave ${left - take}. That is lost for the other, so ${left} is won.${take > 1 ? ' A green line only joins two won piles, it is not the move to make.' : ''}`
            : `${left} left: the moves lead to ${spoken(to)}. ${to.length > 1 ? 'All are won' : 'That is won'} for the other, so ${left} is lost.`, id)
        }
        yield* visit(0, true)
        yield draw('end', `${n} is ${won[0] ? 'won' : 'lost'}, so the answer is ${won[0]}. ${cells.length} places were looked at for only ${n + 1} different piles.`, 0, false)
        return won[0]
      },
      code: {
        python: `
def first_wins(n, k):
    def won(left):
        if left == 0:
            return False                               #@ empty
        for take in range(1, min(k, left) + 1):        #@ move
            if not won(left - take):
                return True                            #@ won
        return False                                   #@ lost

    return won(n)                                      #@ begin end
`,
        js: `
function firstWins(n, k) {
  function won(left) {
    if (left === 0) return false;                      //@ empty
    for (let take = 1; take <= Math.min(k, left); take++) {   //@ move
      if (!won(left - take)) return true;              //@ won
    }
    return false;                                      //@ lost
  }

  return won(n);                                       //@ begin end
}
`,
        java: `
class Solution {
  static boolean firstWins(int n, int k) {
    return won(n, k);                                  //@ begin end
  }

  static boolean won(int left, int k) {
    if (left == 0) return false;                       //@ empty
    for (int take = 1; take <= Math.min(k, left); take++) {   //@ move
      if (!won(left - take, k)) return true;           //@ won
    }
    return false;                                      //@ lost
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

bool won(int left, int k) {
  if (left == 0) return false;                         //@ empty
  for (int take = 1; take <= min(k, left); take++) {   //@ move
    if (!won(left - take, k)) return true;             //@ won
  }
  return false;                                        //@ lost
}

bool firstWins(int n, int k) {
  return won(n, k);                                    //@ begin end
}
`,
      },
    },
    {
      id: 'mark-each-pile',
      name: 'Mark each pile as won or lost, small ones first',
      time: 'O(n · k)', space: 'O(n)',
      cost: 'Each pile from 1 to n gets its mark once, and for that at most k smaller piles are looked at.',
      idea: [
        'A pile is worth the same however the game got there. So its mark is needed only once: write it into a list.',
        'Start with 0, which is lost. Then take the piles in rising order. All piles that a move can lead to are smaller, so their marks are already there.',
        'Look back at the last k marks. Is one of them lost? Then this pile is won, by the move that leads there. Are all of them won? Then it is lost.',
      ],
      right: 'It is the same rule as before, only each pile is asked once. Because of the rising order no mark is read before it is written.',
      use: 'The way for all games with one pile, also when only certain numbers may be taken and no short rule is known.',
      growth: false,
      views: { wins: { type: 'row', label: 'mark of each pile, for the one to move' } },
      *steps({ n, k }) {
        const wins = [false], word = (w) => (w === undefined ? '' : w ? 'won' : 'lost')
        // Won piles are green and lost ones red, as in the tree. The pile in focus and those it leads to stand out.
        const draw = (at, say, left, look = []) => {
          const rest = upTo(n + 1).filter((s) => s !== left && !look.includes(s) && wins[s] !== undefined)
          return { at, say, vars: { left }, wins: { cells: upTo(n + 1).map((s) => word(wins[s])), tone: { good: rest.filter((s) => wins[s]), bad: rest.filter((s) => !wins[s]), pair: look, now: [left] } } }
        }
        yield draw('begin', `We mark each pile up to ${n}: won or lost for the one who has to move. Pile 0 is lost, as the other one took the last shell.`, 0)
        for (let left = 1; left <= n; left++) {
          const reach = upTo(Math.min(k, left)).map((i) => left - 1 - i), to = reach.find((s) => !wins[s])
          wins[left] = to !== undefined
          yield draw(wins[left] ? ['look', 'won'] : ['look', 'lost'], wins[left]
            ? `Pile ${left}: a move of ${left - to} leads to ${to}, and ${to} is lost for the other one. So ${left} is won.`
            : `Pile ${left}: the moves lead to ${spoken([...reach].reverse())}. ${reach.length > 1 ? 'All of them are' : 'It is'} won for the other one. There is no good move, so ${left} is lost.`, left, to !== undefined ? [to] : reach)
        }
        const lost = upTo(n + 1).filter((s) => !wins[s])
        yield draw('end', `Pile ${n} is ${word(wins[n])}, so the answer is ${wins[n]}. ${lost.length > 1 ? `Lost are ${spoken(lost)}, each ${k + 1} after the one before.` : 'Only the empty pile is lost here.'}`, n)
        return wins[n]
      },
      code: {
        python: `
def first_wins(n, k):
    wins = [False] * (n + 1)                           #@ begin
    for left in range(1, n + 1):
        for take in range(1, min(k, left) + 1):        #@ look lost
            if not wins[left - take]:
                wins[left] = True                      #@ won
                break
    return wins[n]                                     #@ end
`,
        js: `
function firstWins(n, k) {
  const wins = Array(n + 1).fill(false);               //@ begin
  for (let left = 1; left <= n; left++) {
    for (let take = 1; take <= Math.min(k, left); take++) {   //@ look lost
      if (!wins[left - take]) {
        wins[left] = true;                             //@ won
        break;
      }
    }
  }
  return wins[n];                                      //@ end
}
`,
        java: `
class Solution {
  static boolean firstWins(int n, int k) {
    boolean[] wins = new boolean[n + 1];               //@ begin
    for (int left = 1; left <= n; left++) {
      for (int take = 1; take <= Math.min(k, left); take++) {   //@ look lost
        if (!wins[left - take]) {
          wins[left] = true;                           //@ won
          break;
        }
      }
    }
    return wins[n];                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool firstWins(int n, int k) {
  vector<bool> wins(n + 1, false);                     //@ begin
  for (int left = 1; left <= n; left++) {
    for (int take = 1; take <= min(k, left); take++) { //@ look lost
      if (!wins[left - take]) {
        wins[left] = true;                             //@ won
        break;
      }
    }
  }
  return wins[n];                                      //@ end
}
`,
      },
    },
    {
      id: 'fill-up-each-round',
      name: 'Fill up each round to k + 1',
      time: 'O(1)', space: 'O(1)',
      cost: 'One division with remainder, no matter how large the pile is.',
      idea: [
        'The lost piles are the multiples of k + 1. The reason is a reply that always works: if the other one takes x shells, take k + 1 − x. Then the two of you have taken exactly k + 1 together.',
        'So divide n by k + 1. If something is left over, the first takes just this remainder and from then on fills up each round. If nothing is left over, the second one does that.',
      ],
      right: 'If the other one takes x, from 1 to k, then k + 1 − x is also from 1 to k, so the reply is always allowed. A multiple of k + 1 stays a multiple after each round and gets smaller, until 0 is reached right after a reply. So whoever must move at a multiple never takes the last shell.',
      use: 'Whenever 1 to k may be taken. If the allowed numbers have gaps, make the list of won and lost piles first and look for a pattern in it.',
      views: { pile: { type: 'row', label: 'shells, in groups of k + 1', index: false } },
      *steps({ n, k }) {
        const group = k + 1, rest = n % group, winner = rest ? 'first' : 'second', other = rest ? 'second' : 'first'
        const spans = (left) => Object.fromEntries(upTo(Math.floor(left / group)).map((g) => [`${g + 1}`, [g * group, g * group + k]]))
        const draw = (at, say, left, tone = {}, whole = n) => ({ at, say, vars: { group, rest }, pile: { cells: upTo(n).map((i) => i + 1), span: spans(whole), tone: { gone: upTo(n).filter((i) => i >= left), ...tone } } })
        yield draw('rest', `Who can force the last shell? Divide the pile into groups of k + 1 = ${group}. ${rest ? `rest is what does not fit into a group: ${rest}.` : 'Nothing is left over, so rest is 0.'}`, n, rest ? { now: upTo(n).filter((i) => i >= n - rest) } : {})
        let left = n - rest
        yield draw('end', rest
          ? `The first takes this rest, ${rest}. ${left ? `Now the second has to move, and ${left} shells in full groups are there.` : 'That was the last shell already.'}`
          : `The first has to break into a group. ${k === 1 ? 'One shell is' : `At most ${k} are`} allowed, so no group can go in one move.`, left, {}, left)
        for (let round = 0; left; round++) {
          const x = (round % k) + 1, reply = group - x
          yield draw('end', `The ${other} takes ${x}, for example. The ${winner} replies with ${group} − ${x} = ${reply}, and the group is gone.${left > group ? '' : ' That includes the last shell.'}`, left - group, { now: upTo(n).filter((i) => i >= left - x && i < left), pair: upTo(n).filter((i) => i >= left - group && i < left - x) }, left)
          left -= group
        }
        yield draw('end', `${n} divided by ${group} leaves ${rest}. ${rest ? 'The first can take this rest, so the answer is true.' : 'The first cannot leave a multiple, so the answer is false.'}`, 0, {}, 0)
        return rest !== 0
      },
      code: {
        python: `
def first_wins(n, k):
    group = k + 1
    rest = n % group                                   #@ rest
    return rest != 0                                   #@ end
`,
        js: `
function firstWins(n, k) {
  const group = k + 1;
  const rest = n % group;                              //@ rest
  return rest !== 0;                                   //@ end
}
`,
        java: `
class Solution {
  static boolean firstWins(int n, int k) {
    int group = k + 1;
    int rest = n % group;                              //@ rest
    return rest != 0;                                  //@ end
  }
}
`,
        cpp: `
bool firstWins(int n, int k) {
  int group = k + 1;
  int rest = n % group;                                //@ rest
  return rest != 0;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets both always take as many as they may',
      js: `
function firstWins(n, k) {
  return Math.ceil(n / k) % 2 === 1;
}
`,
    },
    {
      name: 'Looks only at whether n is odd',
      js: `
function firstWins(n, k) {
  return n % 2 === 1;
}
`,
    },
    {
      name: 'Divides by k and not by k + 1',
      js: `
function firstWins(n, k) {
  return n % k !== 0;
}
`,
    },
    {
      name: 'Thinks that the first wins only by taking all at once',
      js: `
function firstWins(n, k) {
  return n <= k;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking as many as possible', text: 'Much at once is not the aim. What counts is what you leave behind. With 6 shells and k = 3 the first must not take 3, because then the other one takes the last 3. Taking 2 wins.', wrong: 'Lets both always take as many as they may', shows: { n: 6, k: 3 } },
    { title: 'Looking at even and odd', text: 'That is right only when 1 is the largest move. With k = 3 every fourth pile is lost, and 6 is won although it is even.', wrong: 'Looks only at whether n is odd', shows: { n: 6, k: 3 } },
    { title: 'Being off by one with the remainder', text: 'A pile of k shells is won at once. The first pile you cannot win is k + 1, and this is the length of a round.', wrong: 'Divides by k and not by k + 1', shows: { n: 4, k: 4 } },
    { title: 'Mixing up whose pile it is', text: 'The mark of a pile is always meant for the one who has to move there. After your move that is the other one. So you want to leave a lost pile, not a won one.' },
  ],
  questions: [
    { q: 'What do won and lost mean in such a game?', a: 'A place in the game is won if the one to move has at least one move to a lost place. It is lost if there is no such move. The end of the game, where nothing can be taken, is lost. All other marks follow from this one.' },
    { q: 'What should the first take?', a: 'The remainder of n divided by k + 1. After that the other one always faces a multiple of k + 1. If the remainder is 0, no move wins against good play. Then take 1 and hope for a mistake.' },
    { q: 'What if the last shell loses?', a: 'Then you want to leave exactly one shell to the other. The lost piles are 1, k + 2, 2k + 3 and so on, always one more than a multiple of k + 1.' },
    { q: 'And if there are several piles?', a: 'With several piles you can answer in another pile, so filling up is not enough any more. For this there is the rule with XOR. Here it is used on the remainders of the piles by k + 1.' },
    { q: 'Does the rule also work for huge numbers?', a: 'Yes, it needs only one division. In JavaScript whole numbers are exact up to 9,007,199,254,740,991. For larger ones use BigInt.' },
  ],
}
