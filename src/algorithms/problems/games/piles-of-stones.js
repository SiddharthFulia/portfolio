const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const sorted = (piles) => [...piles].sort((a, b) => a - b)
const plural = (n, word) => (n === 1 ? `1 ${word}` : `${n} ${word}s`)
const xorOf = (piles) => piles.reduce((x, p) => x ^ p, 0)
// The sizes 1, 2, 4, … that the piles need, largest first
const sizesOf = (piles) => { const out = [1]; while (out[0] * 2 <= Math.max(...piles)) out.unshift(out[0] * 2); return out }
const bits = (x, sizes) => sizes.map((s) => (x & s ? 1 : 0))
const heads = (sizes) => (sizes.length < 8 ? sizes.map(String) : undefined)
const partsOf = (p, sizes) => sizes.filter((s) => p & s)
// A move after which nothing is alone: which pile, and how many are left in it
const repair = (piles) => { const x = xorOf(piles), i = piles.findIndex((p) => (p ^ x) < p); return x ? { i, left: piles[i] ^ x } : null }

export default {
  rank: 367,
  title: 'Win a game with piles of stones',
  known: ['Nim'],
  also: ['nim game', 'nim sum', 'game of nim with several piles', 'last stone wins', 'xor game'],
  level: 'medium',
  sections: ['bits'],
  tags: ['game theory', 'bit tricks', 'memoization', 'recursion'],
  topics: [],
  about: 'Two players in turn take any number of stones from one pile, and the last stone wins. Can the first force it?',

  task: [
    'Two sisters have gathered chestnuts and put them into baskets. The list `baskets` says how many lie in each. They take turns. In a turn you choose one basket and take as many out of it as you like, at least one and at most all of them.',
    'Whoever takes the very last chestnut may keep them all. Both play as well as possible. Return true if the sister who begins wins, otherwise false. If all baskets are empty from the start, she cannot move and loses.',
  ],
  call: {
    name: 'beginnerWins',
    takes: { baskets: { type: 'int[]', label: 'Chestnuts in the baskets', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 4 } },
    gives: 'bool',
  },
  examples: [
    { in: { baskets: [1, 2, 5] }, out: true, why: 'Take 2 out of the basket with 5. That leaves 1, 2 and 3, and from there every move can be answered.' },
    { in: { baskets: [1, 2, 3] }, out: false, why: 'If a basket is emptied, two different ones are left and can be made equal. After any other move the second sister also finds a good answer.' },
    { in: { baskets: [4, 4] }, out: false, why: 'Whatever is taken from one basket, the second sister takes from the other. So she always has the last move.' },
  ],
  limits: [
    { is: '1 to 100,000 baskets', so: 'One walk through the list is fine. Remembering every state of the game is not: the number of states grows with each basket.' },
    { is: '0 to 1,000,000,000 chestnuts in each', so: 'You cannot even list the moves from a single basket. 30 digits in base two are enough for each number.' },
  ],
  hints: [
    'Start with two baskets. What does the second sister do when both hold the same number? And who wins when they hold different ones?',
    'With 1, 2 and 3 the one to move loses, although no two baskets are equal. Think of the 3 as a 2 and a 1.',
    'Split each basket into groups of 1, 2, 4, 8 and so on, each size at most once. What does a move do when every size appears an even number of times?',
  ],
  asks: {
    views: { baskets: { type: 'row', label: 'chestnuts in each basket' } },
    *steps({ baskets }) {
      const draw = (say, cells = baskets, tone = {}) => ({ say, baskets: { cells, tone } })
      yield draw('Three baskets with 1, 2 and 5 chestnuts. Two sisters take turns.')
      yield draw('In a turn you take from one basket only, but as many as you like. Here 5 turn into 3.', [1, 2, 3], { now: [2] })
      yield draw('Taking from two baskets in one turn is not allowed.', [0, 1, 5], { bad: [0, 1] })
      yield draw('Whoever takes the last chestnut of all wins. If you find only empty baskets, you have lost.', [0, 0, 0], { gone: [0, 1, 2] })
      yield draw('Can the sister who begins win, however well the other one plays? With 1, 2 and 5 she can, so the answer is true.')
    },
  },
  cases: [
    { name: 'One basket', in: { baskets: [9] } },
    { name: 'Nothing to take', in: { baskets: [0, 0] } },
    { name: 'One basket is empty', in: { baskets: [0, 3, 3] } },
    { name: 'Four baskets with one each', in: { baskets: [1, 1, 1, 1] } },
    { name: 'Four different baskets, lost', in: { baskets: [1, 2, 4, 7] } },
    { name: 'Different, and still lost', in: { baskets: [2, 4, 6] } },
    { name: 'Two pairs that are not neighbours', in: { baskets: [3, 6, 3, 6] } },
    { name: 'One too many', in: { baskets: [8, 7, 14] } },
    { name: 'Only the largest group is alone', in: { baskets: [1, 2, 11] } },
  ],
  large: [20, 100000],
  random(r, size) {
    const n = size ?? r.int(1, 4), baskets = size ? r.ints(n, 0, 536870911) : r.ints(n, 0, 5)
    if (n > 1 && r.chance(0.4)) baskets[n - 1] = xorOf(baskets.slice(0, -1))
    return { baskets }
  },
  worst: (n) => ({ baskets: Array(n).fill(1000000000) }),

  approaches: [
    {
      id: 'remember-each-position',
      name: 'Try all moves, remember each position',
      time: 'O(n · pⁿ⁺¹)', space: 'O(pⁿ)',
      cost: 'With n baskets of up to p chestnuts there are about pⁿ positions, and from each one up to n · p moves. The order of the baskets does not matter, which saves some of them. For 1, 2, 5 it looks at 18 positions.',
      idea: [
        'A position is what lies in the baskets. It is **lost** if the one who has to move loses against good play, and won if she can force the win. With empty baskets it is lost: the other one has just taken the last chestnut.',
        'Every other position gets its mark from those one can move to. If one of them is lost, move there, and the other one has the problem: this position is won. If all of them are won for the other, it is lost.',
        'Many ways lead to the same position. So write the marks down, and sort the baskets first, so that 2, 0, 1 and 0, 1, 2 count as one.',
      ],
      right: 'Each move takes something away, so every chain of moves ends at empty baskets, and there the mark is known. For all others the mark follows from marks that are found before. The result is the outcome under best play on both sides, because all moves are considered.',
      use: 'For small baskets, and for games whose rule nobody knows yet. Looking at the lost positions is the way to find such a rule.',
      views: { position: { type: 'row', label: 'position, smallest basket first' }, lost: { type: 'set', label: 'lost positions so far' } },
      *steps({ baskets }) {
        const known = new Map(), lost = [], name = (p) => p.join(' ')
        const draw = (at, say, position, tone = {}, look = '') => ({ at, say, vars: { marked: known.size }, position: { cells: position, tone }, lost: { cells: lost.map(name), tone: { [look === name(position) ? 'bad' : 'good']: look ? [look] : [] } } })
        const start = sorted(baskets)
        yield draw('begin', `Is ${name(start)} won or lost for the one who has to move? That depends on all positions behind it, so we go down to the empty baskets first. marked counts the marks.`, start)
        function* visit(position) {
          const key = name(position)
          if (known.has(key)) return known.get(key)
          if (!position.at(-1)) {
            known.set(key, false); lost.push(position)
            yield draw('empty', `${key}: nothing to take. The other one took the last chestnut, so this position is lost.`, position, {}, key)
            return false
          }
          const reached = new Set()
          for (const i of position.keys()) for (let left = 0; left < position[i]; left++) {
            const next = sorted(position.map((p, j) => (j === i ? left : p)))
            reached.add(name(next))
            if (!(yield* visit(next))) {
              known.set(key, true)
              yield draw(['move', 'won'], `${key}: take ${position[i] - left} from the ${position[i]}. That leaves ${name(next)}, which is lost for the other one. So this one is won.`, position, { now: [i] }, name(next))
              return true
            }
          }
          known.set(key, false); lost.push(position)
          const all = [...reached]
          yield draw('lost', `${key}: ${all.length > 4 ? `the moves lead to ${all.length} positions, such as ${spoken(all.slice(0, 2))}. All are` : all.length > 1 ? `the moves lead to ${spoken(all)}. All are` : `the only move leads to ${all[0]}. It is`} won for the other one. So it is lost.`, position, { bad: [...position.keys()] }, key)
          return false
        }
        const answer = yield* visit(start)
        yield draw('end', `${name(start)} is ${answer ? 'won' : 'lost'}, so the answer is ${answer}. ${plural(known.size, 'position')} ${known.size > 1 ? 'were' : 'was'} marked, and only ${lost.length} of them ${lost.length > 1 ? 'are' : 'is'} lost.`, start)
        return answer
      },
      code: {
        python: `
def beginner_wins(baskets):
    known = {}

    def won(position):
        if position[-1] == 0:
            return False                               #@ empty
        if position in known:
            return known[position]
        known[position] = False                        #@ lost
        for i, size in enumerate(position):
            for left in range(size):                   #@ move
                next_one = position[:i] + (left,) + position[i + 1:]
                if not won(tuple(sorted(next_one))):
                    known[position] = True             #@ won
                    return True
        return False

    return won(tuple(sorted(baskets)))                 #@ begin end
`,
        js: `
function beginnerWins(baskets) {
  const known = new Map();

  function won(position) {
    position.sort((a, b) => a - b);
    if (position[position.length - 1] === 0) return false;   //@ empty
    const key = position.join(' ');
    if (known.has(key)) return known.get(key);
    known.set(key, false);                             //@ lost
    for (let i = 0; i < position.length; i++) {
      for (let left = 0; left < position[i]; left++) { //@ move
        const next = [...position];
        next[i] = left;
        if (!won(next)) {
          known.set(key, true);                        //@ won
          return true;
        }
      }
    }
    return false;
  }

  return won([...baskets]);                            //@ begin end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean beginnerWins(int[] baskets) {
    return won(baskets.clone(), new HashMap<>());      //@ begin end
  }

  static boolean won(int[] position, Map<String, Boolean> known) {
    Arrays.sort(position);
    if (position[position.length - 1] == 0) return false;   //@ empty
    String key = Arrays.toString(position);
    if (known.containsKey(key)) return known.get(key);
    known.put(key, false);                             //@ lost
    for (int i = 0; i < position.length; i++) {
      for (int left = 0; left < position[i]; left++) { //@ move
        int[] next = position.clone();
        next[i] = left;
        if (!won(next, known)) {
          known.put(key, true);                        //@ won
          return true;
        }
      }
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

bool won(vector<int> position, map<vector<int>, bool>& known) {
  sort(position.begin(), position.end());
  if (position.back() == 0) return false;              //@ empty
  if (known.count(position)) return known[position];
  known[position] = false;                             //@ lost
  for (size_t i = 0; i < position.size(); i++) {
    for (int left = 0; left < position[i]; left++) {   //@ move
      vector<int> next = position;
      next[i] = left;
      if (!won(next, known)) {
        known[position] = true;                        //@ won
        return true;
      }
    }
  }
  return false;
}

bool beginnerWins(const vector<int>& baskets) {
  map<vector<int>, bool> known;
  return won(baskets, known);                          //@ begin end
}
`,
      },
    },
    {
      id: 'groups-in-pairs',
      name: 'Split into groups of 1, 2, 4 and pair them up',
      time: 'O(n · b)', space: 'O(1)',
      cost: 'b is the number of digits in base two, at most 30 here. For each group size all baskets are looked at once.',
      idea: [
        'Two equal baskets are lost for the one to move: whatever she takes, the other one takes the same from the second basket. This trick of copying also works for parts of baskets.',
        'Split each basket into groups of 1, 2, 4, 8 and so on, each size at most once. That is the number in base two: 5 is 4 + 1. Now look at each size over all baskets. An even number of groups can be put into pairs. With an odd number one is left **alone**.',
        'If nothing is alone, the position is lost. If something is, it is won, because one move can put everything back into pairs.',
      ],
      right: 'From a position where all is paired, a move changes a single basket. At least one of its groups appears or vanishes, so that size is odd now. The other way round, take the largest size that is alone and a basket that has it. Take this group out, and put in or take out each smaller size that is alone. The basket gets smaller, since a group is larger than all smaller sizes together. After that all is paired. So the one who can leave pairs does it every time, up to the empty baskets.',
      use: 'To see why the short solution below is right, and to find the winning move by hand.',
      growth: false,
      views: { groups: { type: 'grid', label: 'groups in each basket, last line: how many' } },
      *steps({ baskets }) {
        const sizes = sizesOf(baskets), n = baskets.length, counts = Array(sizes.length).fill('')
        const draw = (at, say, vars, tone = {}, now = baskets, last = counts) => ({ at, say, vars, groups: { rows: [...now.map((p) => bits(p, sizes).map((b, c) => (b ? sizes[c] : ''))), [...last]], top: heads(sizes), left: [...now.map(String), 'count'], tone } })
        const holds = (c, now = baskets) => upTo(n).filter((r) => now[r] & sizes[c])
        yield draw('begin', `Split each basket into groups of 1, 2, 4 and so on: ${sizes.length > 1 ? `${Math.max(...baskets)} is ${partsOf(Math.max(...baskets), sizes).join(' + ')}` : 'here only 1 is needed'}. Then see for each size whether the groups can be put into pairs.`, { alone: 0 })
        const alone = []
        for (let c = sizes.length - 1; c >= 0; c--) {
          const here = holds(c)
          counts[c] = here.length
          if (here.length % 2) alone.unshift(c)
          const who = here.length ? `in ${here.length > 4 ? plural(here.length, 'basket') : `the ${here.length > 1 ? 'baskets' : 'basket'} with ${spoken(here.map((r) => baskets[r]))}`}` : 'in no basket'
          yield draw(here.length % 2 ? ['count', 'alone'] : 'count', `Groups of ${sizes[c]}: ${who}. ${here.length % 2 ? here.length === 1 ? 'It has no partner, so it is alone.' : `${here.length} is odd, so one of them is alone.` : here.length ? `${here.length} is even, so they form ${here.length === 2 ? 'a pair' : 'pairs'}.` : 'Nothing to pair.'}`, { size: sizes[c], alone: alone.length }, { [here.length % 2 ? 'bad' : 'pair']: here.map((r) => [r, c]), now: [[n, c]] })
        }
        const fix = repair(baskets), vars = { alone: alone.length }
        if (!fix) {
          yield draw('end', `Nothing is alone. ${Math.max(...baskets) ? 'Every move changes one basket and breaks a pair, and the other one can always mend it. So the' : 'There is nothing to take either, so the'} answer is false.`, vars, { pair: sizes.flatMap((_, c) => holds(c).map((r) => [r, c])) })
          return false
        }
        const after = baskets.map((p, i) => (i === fix.i ? fix.left : p)), c0 = alone[0]
        yield draw('end', `${spoken(alone.map((c) => sizes[c]))} ${alone.length > 1 ? 'are' : 'is'} alone. The largest of them, ${sizes[c0]}, lies in the basket with ${baskets[fix.i]}. So this is the basket to take from.`, vars, { bad: alone.flatMap((c) => holds(c).map((r) => [r, c])), now: [[fix.i, c0]] })
        yield draw('end', `Take out the ${sizes[c0]}${alone.length > 1 ? ` and change ${alone.length > 2 ? 'the other sizes that are alone' : `the group of ${sizes[alone[1]]}`} too` : ''}: ${baskets[fix.i]} becomes ${fix.left}. ${Math.max(...after) ? 'Now all is in pairs, and the other one has to break one' : 'That was the last chestnut'}. The answer is true.`, vars, { pair: sizes.flatMap((_, c) => holds(c, after).filter((r) => r !== fix.i).map((r) => [r, c])), good: sizes.map((_, c) => [fix.i, c]) }, after, sizes.map((_, c) => holds(c, after).length))
        return true
      },
      code: {
        python: `
def beginner_wins(baskets):
    largest, alone = max(baskets), 0                   #@ begin
    size = 1
    while size <= largest:
        count = 0
        for chestnuts in baskets:
            if chestnuts & size:
                count += 1                             #@ count
        if count % 2 == 1:
            alone += 1                                 #@ alone
        size *= 2
    return alone > 0                                   #@ end
`,
        js: `
function beginnerWins(baskets) {
  let largest = 0, alone = 0;                          //@ begin
  for (const chestnuts of baskets) largest = Math.max(largest, chestnuts);
  for (let size = 1; size <= largest; size *= 2) {
    let count = 0;
    for (const chestnuts of baskets) {
      if (chestnuts & size) count++;                   //@ count
    }
    if (count % 2 === 1) alone++;                      //@ alone
  }
  return alone > 0;                                    //@ end
}
`,
        java: `
class Solution {
  static boolean beginnerWins(int[] baskets) {
    int largest = 0, alone = 0;                        //@ begin
    for (int chestnuts : baskets) largest = Math.max(largest, chestnuts);
    for (int size = 1; size <= largest; size *= 2) {
      int count = 0;
      for (int chestnuts : baskets) {
        if ((chestnuts & size) != 0) count++;          //@ count
      }
      if (count % 2 == 1) alone++;                     //@ alone
    }
    return alone > 0;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool beginnerWins(const vector<int>& baskets) {
  int largest = 0, alone = 0;                          //@ begin
  for (int chestnuts : baskets) largest = max(largest, chestnuts);
  for (int size = 1; size <= largest; size *= 2) {
    int count = 0;
    for (int chestnuts : baskets) {
      if (chestnuts & size) count++;                   //@ count
    }
    if (count % 2 == 1) alone++;                       //@ alone
  }
  return alone > 0;                                    //@ end
}
`,
      },
    },
    {
      id: 'xor-of-all',
      name: 'XOR of all baskets',
      time: 'O(n)', space: 'O(1)',
      cost: 'One XOR for each basket. All group sizes are handled at the same time, because the processor compares all digits of two numbers at once.',
      idea: [
        'XOR, written `^`, compares two numbers digit by digit in base two. Equal digits give 0, different ones give 1. So two equal groups cancel each other, and a group without a partner stays.',
        'Start with 0 and XOR all baskets into it, one after the other. What is left at the end are exactly the groups that are alone. If the result is 0, all is paired and the one who begins loses. Otherwise she wins.',
      ],
      right: 'A digit of the result is 1 exactly if an odd number of baskets has a 1 there. That is the same question as whether a group of this size is alone. The order does not matter, since only odd or even counts.',
      use: 'Always for this game. Many other games turn out to be the same one in disguise, once each part has been given the right number.',
      views: { digits: { type: 'grid', label: 'baskets in base two, last line: XOR so far' } },
      *steps({ baskets }) {
        const sizes = sizesOf(baskets), n = baskets.length, two = (x) => bits(x, sizes).join('')
        let x = 0
        const draw = (at, say, tone, upto) => ({ at, say, vars: { x }, digits: { rows: [...baskets.map((p, r) => (r < upto ? bits(p, sizes) : sizes.map(() => ''))), bits(x, sizes)], top: heads(sizes), left: [...baskets.map(String), 'x'], tone } })
        yield draw('begin', `Which groups have no partner? x collects them: a 1 means that this size is alone so far. At the start x is 0.`, { now: sizes.map((_, c) => [n, c]) }, 0)
        for (const [r, p] of baskets.entries()) {
          const before = x
          x ^= p
          const cancel = partsOf(before & p, sizes), stay = partsOf(p & ~before, sizes)
          yield draw('take', `${two(before)} ^ ${two(p)} = ${two(x)}. ${!p ? 'An empty basket changes nothing.' : [cancel.length ? `The ${spoken(cancel)} from ${p} ${cancel.length > 1 ? 'find partners and cancel' : 'finds a partner and cancels'}.` : '', stay.length ? `The ${spoken(stay)} ${cancel.length ? '' : `from ${p} `}${stay.length > 1 ? 'are' : 'is'} alone for now.` : ''].filter(Boolean).join(' ')}`,
            { pair: sizes.map((_, c) => [r, c]), now: sizes.flatMap((s, c) => (p & s ? [[n, c]] : [])) }, r + 1)
        }
        const fix = repair(baskets)
        yield draw('end', fix
          ? `x is ${two(x)}, not 0: something is alone, so the answer is true. A winning move: ${baskets[fix.i]} ^ ${x} = ${fix.left}, so leave ${fix.left} in the basket with ${baskets[fix.i]}.`
          : 'x is 0: every group has a partner. Whoever has to move now must break a pair, so the answer is false.', { [fix ? 'good' : 'bad']: sizes.map((_, c) => [n, c]) }, n)
        return x !== 0
      },
      code: {
        python: `
def beginner_wins(baskets):
    x = 0                                              #@ begin
    for chestnuts in baskets:
        x ^= chestnuts                                 #@ take
    return x != 0                                      #@ end
`,
        js: `
function beginnerWins(baskets) {
  let x = 0;                                           //@ begin
  for (const chestnuts of baskets) {
    x ^= chestnuts;                                    //@ take
  }
  return x !== 0;                                      //@ end
}
`,
        java: `
class Solution {
  static boolean beginnerWins(int[] baskets) {
    int x = 0;                                         //@ begin
    for (int chestnuts : baskets) {
      x ^= chestnuts;                                  //@ take
    }
    return x != 0;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool beginnerWins(const vector<int>& baskets) {
  int x = 0;                                           //@ begin
  for (int chestnuts : baskets) {
    x ^= chestnuts;                                    //@ take
  }
  return x != 0;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks at whether the total is odd',
      js: `
function beginnerWins(baskets) {
  let odd = 0;
  for (const p of baskets) odd = (odd + p) % 2;
  return odd === 1;
}
`,
    },
    {
      name: 'Lets everybody take whole baskets only',
      js: `
function beginnerWins(baskets) {
  return baskets.filter((p) => p > 0).length % 2 === 1;
}
`,
    },
    {
      name: 'Pairs up equal baskets, but no parts of baskets',
      js: `
function beginnerWins(baskets) {
  const single = new Set();
  for (const p of baskets) {
    if (!p) continue;
    if (single.has(p)) single.delete(p);
    else single.add(p);
  }
  return single.size > 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up all chestnuts', text: 'Odd or even would decide if only one chestnut could be taken at a time. But you may take several at once, so an even total decides nothing: 1, 2, 5 is won and 1, 2, 3 is lost.', wrong: 'Looks at whether the total is odd', shows: { baskets: [1, 2, 5] } },
    { title: 'Always emptying a basket', text: 'With 1, 2 and 5 it is wrong to empty a basket: two different ones are left, and the other sister makes them equal. Good moves often leave something behind.', wrong: 'Lets everybody take whole baskets only', shows: { baskets: [2, 5] } },
    { title: 'Seeing only equal baskets as pairs', text: '1, 2 and 3 are three different numbers, but 3 is 2 + 1, and both parts have a partner in another basket. So this is lost as well.', wrong: 'Pairs up equal baskets, but no parts of baskets', shows: { baskets: [1, 2, 3] } },
    { title: 'Using XOR like a plus sign', text: '`x ^ p` can be smaller than x: equal digits cancel. In some languages `^` also binds weaker than a comparison, so `x ^ p == 0` needs brackets.' },
  ],
  questions: [
    { q: 'What is the winning move?', a: 'Work out the XOR of all baskets, called x. Find a basket p for which `p ^ x` is smaller than p, and leave `p ^ x` in it. After that the XOR of all is 0. If x is 0 from the start, there is no winning move.' },
    { q: 'Why groups of 1, 2, 4, 8 and not others?', a: 'Every number can be built from them in exactly one way, with each size at most once. And each size is larger by one than all smaller ones together. This is why a basket always gets smaller when its largest lonely group goes.' },
    { q: 'What changes if the last chestnut loses?', a: 'Little. Play the same way until only one basket has more than one chestnut. Then take from it so that an odd number of single ones is left for the other player.' },
    { q: 'Why is the game taught so often?', a: 'By a theorem of Sprague and Grundy, every game in which both players have the same moves and the last move wins can be replaced by a single basket of a certain size. Several such games side by side are then piles like these.' },
    { q: 'What if at most k may be taken at once?', a: 'Then take the remainder of each basket by k + 1 first and XOR these. Full rounds of k + 1 can always be answered within the same basket.' },
  ],
  related: ['take-one-to-k-stones', 'number-without-a-partner'],
}
