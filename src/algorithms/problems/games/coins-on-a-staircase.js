const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const gold = (n) => (n === 1 ? '1 coin' : `${n} coins`)
const oddOnes = (coins) => coins.flatMap((c, i) => (i % 2 ? [] : [{ step: i + 1, coins: c }]))
const xorOdd = (coins) => oddOnes(coins).reduce((x, s) => x ^ s.coins, 0)
const down = (coins, i, many) => coins.map((c, j) => (j === i ? c - many : j === i - 1 ? c + many : c))
// The staircase from the side: the street on the left, then step 1, 2, 3 … with the coins on top of each.
// look(step) gives the tone of a step, 0 is the street. moves are pairs [from, to] of steps.
const stairs = (coins, { look = () => '', street = '', moves = [] } = {}) => {
  const n = coins.length, tone = { gone: [] }, place = (s) => [n - s, s]
  const rows = Array.from({ length: n + 1 }, (_, r) => Array.from({ length: n + 1 }, (_, c) => (r > n - c ? '#' : r < n - c ? '' : c ? coins[c - 1] : street)))
  rows.forEach((row, r) => row.forEach((_, c) => { if (r < n - c) tone.gone.push([r, c]) }))
  for (let s = 0; s <= n; s++) { const t = look(s); if (t) (tone[t] ??= []).push(place(s)) }
  return { rows, top: ['street', ...coins.map((_, i) => `${i + 1}`)], tone, arrows: moves.map(([a, b]) => [place(a), place(b)]) }
}

export default {
  rank: 774,
  title: 'Coins on a staircase',
  known: ['Staircase Nim'],
  also: ['stair nim', 'nim on a staircase', 'move coins down the stairs game'],
  level: 'hard',
  tags: ['game theory', 'bit tricks', 'memoization', 'recursion'],
  topics: [],
  about: 'Coins lie on the steps of a staircase. Two players take turns carrying some of them one step down. Whoever moves the last one wins.',

  task: [
    'After a wedding, coins lie on the steps of the town hall: `coins[0]` of them on step 1, the lowest one, `coins[1]` on step 2 and so on. Lena and Max have made a game of it. In a turn one chooses a **single step**, picks up as many coins there as one likes, at least one, and puts them down one step lower.',
    'From step 1 they go down to the street, and there they stay. Whoever puts the last coin on the street gets all of them. Lena begins, and both play as well as possible. Return true if Lena can make sure that she wins, otherwise false.',
  ],
  call: {
    name: 'canLenaWin',
    takes: { coins: { type: 'int[]', label: 'Coins, from step 1 up', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 5 } },
    gives: 'bool',
    valid: ({ coins }) => (coins.some((c) => c > 0) ? undefined : 'At least one coin has to lie on the stairs.'),
  },
  examples: [
    { in: { coins: [2, 2, 1] }, out: true, why: 'Lena puts 1 coin of step 1 on the street. Now 1, 2 and 1 coins lie on the steps, and she has a good answer to every move of Max.' },
    { in: { coins: [0, 3] }, out: false, why: 'All coins lie on step 2. Whatever Lena brings down to step 1, Max puts on the street at once. So he also moves the last one.' },
    { in: { coins: [0, 0, 2] }, out: true, why: 'Lena carries both coins from step 3 to step 2. Now Max stands before a staircase like the one Lena had in the example above.' },
    { in: { coins: [1, 0, 2, 1, 3] }, out: false, why: 'The odd steps hold 1, 2 and 3 coins, and 3 is 1 + 2. So each part has a partner on another odd step, and Max always has an answer. The coin on step 4 changes nothing.' },
  ],
  limits: [
    { is: '1 to 100,000 steps', so: 'The staircases that can follow from one like that cannot be counted, let alone tried. One walk over the steps has to be enough.' },
    { is: '0 to 1,000,000,000 coins on a step', so: 'Even a single step allows a billion moves. The number itself has to say who wins.' },
  ],
  hints: [
    'Let all coins lie on step 2. Lena brings some of them down to step 1. What does Max do? And what if she brings down fewer?',
    'Coins have just come from step 4 to step 3. What can the other one do, so that step 3 holds as many coins as before?',
    'So for coins on some of the steps there is always an answer. Leave these steps out. What happens to a coin that is taken from one of the other steps? Think of a game with piles of stones.',
  ],
  asks: {
    views: { town: { type: 'grid', look: 'map', label: 'the stairs from the side, with their coins' } },
    *steps({ coins }) {
      const draw = (say, now, more) => ({ say, town: stairs(now, more) })
      yield draw('The staircase of the town hall. 2 coins lie on step 1, 2 coins on step 2 and 1 coin on step 3.', coins)
      yield draw('Say Lena takes both coins of step 2 and puts them down on step 1. Now 4 coins lie there.', [4, 0, 1], { look: (s) => (s === 1 ? 'now' : ''), moves: [[2, 1]] })
      yield draw('Max may now put coins of step 1 on the street, as many as he likes. Here he takes 3 of the 4.', [1, 0, 1], { look: (s) => (s ? '' : 'pair'), street: 3, moves: [[1, 0]] })
      yield draw('A coin moves one step in a turn, not more. From step 3 to the street in one go is not allowed.', [1, 0, 1], { look: (s) => (s === 3 ? 'bad' : ''), street: 3, moves: [[3, 0]] })
      yield draw('Whoever puts the last coin on the street gets all of them.', [0, 0, 0], { look: (s) => (s ? '' : 'good'), street: 5 })
      yield draw('Lena begins. If she plays better than here, she can make sure that she moves the last coin. Return true.', coins)
    },
  },
  cases: [
    { name: 'A single step', in: { coins: [4] } },
    { name: 'One coin on step 4', in: { coins: [0, 0, 0, 1] } },
    { name: 'One coin on every step', in: { coins: [1, 1, 1, 1] } },
    { name: 'Only even steps', in: { coins: [0, 2, 0, 3] } },
    { name: 'The same on steps 1 and 3', in: { coins: [3, 0, 3, 2] } },
    { name: 'Three equal odd steps', in: { coins: [1, 0, 1, 0, 1] } },
    { name: 'Six steps, 2, 3 and 1 on the odd ones', in: { coins: [2, 1, 3, 0, 1, 1] } },
    { name: 'One coin more on step 5', in: { coins: [1, 0, 1, 1, 1, 1] } },
    { name: 'A single step with 536,870,912', in: { coins: [536870912] } },
    { name: 'Seven steps with a single gap', in: { coins: [1, 1, 1, 0, 1, 0, 1] } },
  ],
  large: [16, 100000],
  random(r, size) {
    const n = size ?? r.int(1, 5), odd = r.chance(0.5)
    const coins = size ? r.ints(n, 0, odd ? 536870911 : 1000000000) : r.ints(n, 0, n > 3 ? 2 : 3)
    if (odd) { coins[0] ^= xorOdd(coins); if (size && r.chance(0.3)) coins[0] ^= 2 ** r.int(0, 28) }
    if (!coins.some(Boolean)) coins[r.int(0, n - 1)] = r.int(1, 3)
    return { coins }
  },
  worst: (n) => ({ coins: Array.from({ length: n }, (_, i) => 1000000000 - (i >> 2)) }),

  approaches: [
    {
      id: 'try-every-move',
      name: 'Try every move down the stairs',
      time: 'O(n · cⁿ⁺¹)', space: 'O(cⁿ)',
      cost: 'c is the number of all coins. With 6 steps and 5 coins on each, 749,398 different staircases can come up. With 8 steps there are more than 115 million.',
      idea: [
        'Write a staircase as a row of numbers, step 1 first: `2 2 1`. For each one ask whether the child whose turn it is wins. Then call it **won**, otherwise **lost**.',
        'If all steps are empty, the other child has just moved the last coin. So `0 0 0` is lost.',
        'For any other staircase make each move once and look at what is left for the other child. If one move leaves a lost staircase, this one is won. If there is no such move, it is lost. Keep all results, because different moves often lead to the same staircase.',
      ],
      right: 'With each move some coins come closer to the street, so the game cannot go on for ever. The results are built up from the empty stairs, and at each staircase all moves are looked at.',
      use: 'For a few steps with few coins. The list of lost staircases is worth a look: it shows which steps count.',
      views: { town: { type: 'grid', look: 'map', label: 'one staircase, the arrow is a winning move' }, lost: { type: 'set', label: 'lost staircases so far, step 1 first' } },
      *steps({ coins }) {
        const known = new Map(), told = [], lost = [], name = (p) => p.join(' '), LONG = 24
        let shown = 0, saidWon = false, saidLost = false
        const draw = (at, say, p, more, tone = {}) => ({ at, say, vars: { found: known.size }, town: stairs(p, more), lost: { cells: [...lost], tone } })
        yield draw('begin', `Is ${name(coins)} won or lost for Lena? That depends on all that can follow. So go down to the empty stairs first. found counts the staircases with a result.`, coins)
        function* tell() {
          if (!told.length) return
          const list = told.splice(0), [p, i, many, next] = list[0], first = !saidWon
          if (shown >= LONG) return
          shown++
          saidWon = true
          yield draw('won', list.length > 1
            ? `${shown < 6 ? 'These are won, because one move makes each of them a lost one' : 'Won as well'}: ${spoken(list.map(([q, , , to], j) => `${name(q)}${j ? '' : ' (drawn)'} becomes ${name(to)}`))}.`
            : first ? `${name(p)}: carry ${gold(many)} down from step ${i + 1}. That leaves ${name(next)}, which is lost for the other child. So ${name(p)} is won.`
              : `${name(p)}: carry ${gold(many)} down from step ${i + 1}, and ${name(next)} is left, a lost one. So ${name(p)} is won.`,
          p, { look: (s) => (s === i + 1 ? 'now' : ''), moves: [[i + 1, i]] }, { pair: [...new Set(list.map(([, , , to]) => name(to)))] })
        }
        function* visit(p) {
          const key = name(p)
          if (known.has(key)) return known.get(key)
          if (p.every((c) => !c)) {
            known.set(key, false); lost.push(key); shown++
            yield draw('empty', `${key}: the other child has just moved the last coin and gets all of them. So the empty stairs are lost.`, p, {}, { bad: [key] })
            return false
          }
          const after = []
          for (let i = 0; i < p.length; i++) for (let many = p[i]; many > 0; many--) {
            const next = down(p, i, many)
            after.push(name(next))
            if (yield* visit(next)) continue
            known.set(key, true)
            if (told.length === (p.length > 4 ? 3 : 4)) yield* tell()
            told.push([p, i, many, next])
            return true
          }
          yield* tell()
          known.set(key, false)
          if (shown >= LONG) return false
          shown++
          lost.push(key)
          const whom = saidLost ? '' : ' for the other child'
          saidLost = true
          yield draw('lost', `${key}: ${after.length === 1 ? `the only move leaves ${after[0]}, and that is won${whom}` : after.length > 4 ? `each of the ${after.length} moves leaves a won one` : `the moves leave ${spoken(after)}, all of them won${whom}`}. So ${key} is lost.`, p, { look: (s) => (s && p[s - 1] ? 'bad' : '') }, { bad: [key] })
          return false
        }
        const answer = yield* visit([...coins])
        yield* tell()
        const n = coins.length
        if (shown >= LONG) yield draw([], `In the same way all other staircases that can follow get their result. In the end there are ${known.size.toLocaleString('en-GB')}. The list shows the first of the lost ones.`, coins)
        yield draw('end', `${name(coins)} is ${answer ? 'won' : 'lost'}. Return ${answer}. ${n > 4 ? 'Whether a staircase is lost depends on steps 1, 3 and 5 only.' : n > 2 ? `Now look at the lost ones: steps 1 and 3 hold the same each time, and ${n > 3 ? 'steps 2 and 4' : 'step 2'} can hold anything.` : n > 1 ? 'Now look at the lost ones: step 1 is empty each time, and step 2 can hold anything.' : ''}`.trim(), coins)
        return answer
      },
      code: {
        python: `
def can_lena_win(coins):
    known = {}

    def won(stairs):
        if sum(stairs) == 0:
            return False                               #@ empty
        if stairs in known:
            return known[stairs]
        known[stairs] = False                          #@ lost
        for i in range(len(stairs)):
            for many in range(stairs[i], 0, -1):
                after = list(stairs)
                after[i] -= many
                if i > 0:
                    after[i - 1] += many
                if not won(tuple(after)):
                    known[stairs] = True               #@ won
                    return True
        return False

    return won(tuple(coins))                           #@ begin end
`,
        js: `
function canLenaWin(coins) {
  const known = new Map();

  function won(stairs) {
    if (stairs.every((c) => c === 0)) return false;    //@ empty
    const key = stairs.join(' ');
    if (known.has(key)) return known.get(key);
    for (let i = 0; i < stairs.length; i++) {
      for (let many = stairs[i]; many > 0; many--) {
        const after = [...stairs];
        after[i] -= many;
        if (i > 0) after[i - 1] += many;
        if (!won(after)) {
          known.set(key, true);                        //@ won
          return true;
        }
      }
    }
    known.set(key, false);                             //@ lost
    return false;
  }

  return won(coins);                                   //@ begin end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canLenaWin(int[] coins) {
    return won(coins, new HashMap<>());                //@ begin end
  }

  static boolean won(int[] stairs, Map<String, Boolean> known) {
    boolean empty = true;
    for (int c : stairs) if (c > 0) empty = false;
    if (empty) return false;                           //@ empty
    String key = Arrays.toString(stairs);
    if (known.containsKey(key)) return known.get(key);
    for (int i = 0; i < stairs.length; i++) {
      for (int many = stairs[i]; many > 0; many--) {
        int[] after = stairs.clone();
        after[i] -= many;
        if (i > 0) after[i - 1] += many;
        if (!won(after, known)) {
          known.put(key, true);                        //@ won
          return true;
        }
      }
    }
    known.put(key, false);                             //@ lost
    return false;
  }
}
`,
        cpp: `
#include <map>
#include <vector>
using namespace std;

bool won(const vector<int>& stairs, map<vector<int>, bool>& known) {
  bool empty = true;
  for (int c : stairs) if (c > 0) empty = false;
  if (empty) return false;                             //@ empty
  auto found = known.find(stairs);
  if (found != known.end()) return found->second;
  for (size_t i = 0; i < stairs.size(); i++) {
    for (int many = stairs[i]; many > 0; many--) {
      vector<int> after = stairs;
      after[i] -= many;
      if (i > 0) after[i - 1] += many;
      if (!won(after, known)) {
        known[stairs] = true;                          //@ won
        return true;
      }
    }
  }
  known[stairs] = false;                               //@ lost
  return false;
}

bool canLenaWin(const vector<int>& coins) {
  map<vector<int>, bool> known;
  return won(coins, known);                            //@ begin end
}
`,
      },
    },
    {
      id: 'only-the-odd-steps',
      name: 'Leave out the even steps, pair the rest',
      time: 'O(n · b)', space: 'O(1)',
      cost: 'One walk over the odd steps for each group size 1, 2, 4 and so on. b is the number of sizes, 30 for up to a billion coins.',
      idea: [
        'Coins on the **even** steps 2, 4, 6 do not count. If somebody brings some of them down to an odd step, the other child carries exactly these coins on, one step further. Then all odd steps hold what they held before, and the same child has to move again.',
        'What about a coin that is taken from an odd step? It lands on an even step or on the street, where it does not count any more. So it is as if it had been taken away. Steps 1, 3, 5 are like **piles of stones**, from which one takes as many as one likes.',
        'For piles the rule is known: split each pile into groups of 1, 2, 4, 8 and so on, each size at most once, so 3 is 2 + 1. If some size comes up an odd number of times, the child whose turn it is can win. If all groups find partners, that child loses. In the code `size` begins at `1 << 29`, which is 536,870,912, the largest group in a billion coins, and is halved each time.',
      ],
      right: [
        'Take the child who would win with the piles of the odd steps. After each of its turns all groups have partners there. If the other child moves coins on an odd step, there is an answer as with piles. If the other child brings coins from an even step, they are carried on, and the odd steps are paired again. Why pairs can always be mended is shown with the game “Win a game with piles of stones”.',
        'So this child always has an answer, whatever comes. Every move brings coins closer to the street, so the game ends, and the child who always has an answer makes the last move.',
      ],
      use: 'To see why half of the stairs can be ignored, and to play the game at real stairs.',
      growth: false,
      views: { town: { type: 'grid', look: 'map', label: 'the stairs, orange: the last move' }, piles: { type: 'grid', label: 'odd steps as piles, split into groups' } },
      *steps({ coins }) {
        const n = coins.length, odd = oddOnes(coins), i = coins.findIndex((c, j) => j % 2 && c), first = i > 0 ? down(coins, i, coins[i]) : coins
        const high = Math.max(1, ...odd.map((s) => s.coins)), sizes = [1]
        while (sizes[0] * 2 <= Math.max(high, ...oddOnes(first).map((s) => s.coins))) sizes.unshift(sizes[0] * 2)
        const cells = (now) => oddOnes(now).map((s) => sizes.map((g) => (s.coins & g ? g : '')))
        const even = (s) => (s && s % 2 === 0 ? 'gone' : '')
        const draw = (at, say, now, more = {}, tone = {}, vars = {}) => ({ at, say, vars, town: stairs(now, { look: even, ...more }), piles: { rows: cells(now), left: odd.map((s) => `step ${s.step}`), tone } })
        yield draw('begin', `Only the odd steps count: ${n > 2 ? `here ${spoken(odd.map((s) => s.step))}` : 'here step 1'}. The coins on even steps are drawn faint. Why do they not count?`, coins)
        if (i < 0 && n > 1) yield draw([], 'No coins lie on even steps yet, but they will come there. If somebody then brings some of them down to an odd step, the other child carries exactly these on.', coins)
        if (i > 0) {
          const many = coins[i], these = many === 1 ? 'this coin' : `these ${many}`, place = i > 1 ? `to step ${i - 1}` : 'to the street'
          yield draw([], `Suppose somebody brings ${gold(many)} from step ${i + 1} down to step ${i}. Then ${first[i - 1]} ${first[i - 1] === 1 ? 'lies' : 'lie'} there.`, first, { look: (s) => (s === i ? 'now' : even(s)), moves: [[i + 1, i]] })
          yield draw([], `The other child carries exactly ${these} on ${place}. Now the odd steps hold what they held before, and the first child has to move again.`, down(first, i - 1, many), { look: (s) => (s === i - 1 ? 'now' : even(s)), moves: [[i, i - 1]], street: i === 1 ? many : '' })
        }
        yield draw([], `${i > 0 ? 'Back to the start. ' : ''}A coin that leaves an odd step lands where nothing counts, as if taken away. So ${odd.length > 1 ? 'the odd steps are piles' : 'step 1 is a pile'}, split here into groups of 1, 2, 4 and so on.`, coins, {}, { pair: odd.flatMap((s, r) => sizes.flatMap((g, c) => (s.coins & g ? [[r, c]] : []))) })
        for (const [c, size] of sizes.entries()) {
          if (size > high) continue
          const has = odd.filter((s) => s.coins & size), alone = has.length % 2 === 1
          const at = odd.flatMap((s, r) => (s.coins & size ? [[r, c]] : []))
          yield draw(alone ? ['check', 'alone'] : 'check', `Groups of ${size}: ${has.length ? `on step${has.length > 1 ? 's' : ''} ${spoken(has.map((s) => s.step))}. ${alone ? `${has.length === 1 ? 'It has no partner' : `${has.length} is odd, so one is left without a partner`}, and that is enough: Lena can win.` : 'They are partners.'}` : 'there are none.'}`, coins, {}, { [alone ? 'bad' : 'pair']: at }, { size, count: has.length })
          if (!alone) continue
          const x = xorOdd(coins), s = odd.find((q) => (q.coins ^ x) < q.coins), many = s.coins - (s.coins ^ x), after = down(coins, s.step - 1, many)
          const paired = oddOnes(after).flatMap((q, r) => sizes.flatMap((g, k) => (q.coins & g ? [[r, k]] : [])))
          yield draw([], `Lena carries ${gold(many)} from step ${s.step} ${s.step > 1 ? `to step ${s.step - 1}` : 'to the street'}${s.coins > many ? `, so that ${s.coins - many} ${s.coins - many === 1 ? 'stays' : 'stay'} there` : ''}. ${paired.length ? 'Now every group has a partner' : 'Now the odd steps are empty'}, and she has an answer to all that Max can do. Return true.`, after, { look: (q) => (q === s.step - 1 ? 'now' : even(q)), moves: [[s.step, s.step - 1]], street: s.step === 1 ? many : '' }, { good: paired })
          return true
        }
        yield draw('paired', `${xorOdd(coins) === 0 && odd.every((s) => !s.coins) ? 'No coins lie on odd steps' : 'Every group has a partner'}. So Max has an answer to each move of Lena, and he moves the last coin. Return false.`, coins, {}, { bad: odd.flatMap((s, r) => sizes.flatMap((g, c) => (s.coins & g ? [[r, c]] : []))) })
        return false
      },
      code: {
        python: `
def can_lena_win(coins):
    piles = coins[0::2]                                #@ begin
    size = 1 << 29
    while size > 0:
        count = 0
        for pile in piles:
            if pile & size:
                count += 1
        if count % 2 == 1:                             #@ check
            return True                                #@ alone
        size //= 2
    return False                                       #@ paired
`,
        js: `
function canLenaWin(coins) {
  const piles = coins.filter((c, i) => i % 2 === 0);   //@ begin
  for (let size = 1 << 29; size > 0; size >>= 1) {
    let count = 0;
    for (const pile of piles) {
      if (pile & size) count++;
    }
    if (count % 2 === 1) {                             //@ check
      return true;                                     //@ alone
    }
  }
  return false;                                        //@ paired
}
`,
        java: `
class Solution {
  static boolean canLenaWin(int[] coins) {
    for (int size = 1 << 29; size > 0; size >>= 1) {
      int count = 0;
      for (int i = 0; i < coins.length; i += 2) {      //@ begin
        if ((coins[i] & size) != 0) count++;
      }
      if (count % 2 == 1) {                            //@ check
        return true;                                   //@ alone
      }
    }
    return false;                                      //@ paired
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canLenaWin(const vector<int>& coins) {
  for (int size = 1 << 29; size > 0; size >>= 1) {
    int number = 0;
    for (size_t i = 0; i < coins.size(); i += 2) {     //@ begin
      if (coins[i] & size) number++;
    }
    if (number % 2 == 1) {                             //@ check
      return true;                                     //@ alone
    }
  }
  return false;                                        //@ paired
}
`,
      },
    },
    {
      id: 'xor-of-every-second-step',
      name: 'XOR of every second step',
      time: 'O(n)', space: 'O(1)',
      cost: 'One short operation for every second step, so 50,000 for a staircase with 100,000 steps.',
      idea: [
        'Written in base two, a number shows its groups at once: 3 is `11`, one group of 2 and one of 1, and 2 is `10`.',
        'XOR, written `^`, puts two such numbers below each other. Where both have a 1, or both a 0, the result has 0, otherwise 1. So groups that find a partner vanish, and what is left has none.',
        'Start with `x = 0` and XOR the coins of steps 1, 3, 5 and so on into it, always jumping over one step. If `x` is not 0 at the end, some group is without a partner, and Lena wins.',
      ],
      right: 'A digit of x changes each time a step with this group is read. So at the end it is 1 exactly if the group came up an odd number of times. That is the question which the way before asks for each size on its own. The even steps are left out for the reason given there.',
      use: 'Always. It is a loop of one line, and the thought behind it is which steps to jump over.',
      views: { digits: { type: 'grid', label: 'coins in base two, faint steps are left out' } },
      *steps({ coins }) {
        const sizes = [1], n = coins.length
        while (sizes[0] * 2 <= Math.max(...coins)) sizes.unshift(sizes[0] * 2)
        const bits = (v) => sizes.map((g) => (v & g ? 1 : 0)), two = (v) => bits(v).join('')
        const line = (r) => sizes.map((_, c) => [r, c]), skipped = coins.flatMap((_, r) => (r % 2 ? line(r) : []))
        let x = 0
        const draw = (at, say, tone) => ({ at, say, vars: { x }, digits: { rows: [...coins.map(bits), bits(x)], top: sizes.length < 8 ? sizes.map(String) : undefined, left: [...coins.map((c, i) => `step ${i + 1}`), 'x'], tone: { gone: skipped, ...tone } } })
        yield draw('begin', `x starts at 0. It will show which groups have no partner so far. ${n > 1 ? 'The even steps are left out.' : 'There is only step 1.'}`, { now: line(n) })
        for (let i = 0; i < n; i += 2) {
          const before = x
          x ^= coins[i]
          yield draw('take', `Step ${i + 1} holds ${coins[i]}, in base two ${two(coins[i])}. ${two(before)} ^ ${two(coins[i])} = ${two(x)}.${before & coins[i] ? ' Two equal groups have met and vanish.' : ''}${i + 1 < n ? ` Jump over step ${i + 2}.` : ''}`, { pair: line(i), now: line(n) })
        }
        yield draw('end', `x is ${two(x)}${x ? ` in base two, so not 0. That means some group has no partner, and Lena can win. Return true.` : `. ${oddOnes(coins).some((s) => s.coins) ? 'So all groups have found partners' : 'So nothing lies on the odd steps'}, and Max has an answer to every move. Return false.`}`, { [x ? 'good' : 'bad']: line(n) })
        return x !== 0
      },
      code: {
        python: `
def can_lena_win(coins):
    x = 0                                              #@ begin
    for i in range(0, len(coins), 2):
        x ^= coins[i]                                  #@ take
    return x != 0                                      #@ end
`,
        js: `
function canLenaWin(coins) {
  let x = 0;                                           //@ begin
  for (let i = 0; i < coins.length; i += 2) {
    x ^= coins[i];                                     //@ take
  }
  return x !== 0;                                      //@ end
}
`,
        java: `
class Solution {
  static boolean canLenaWin(int[] coins) {
    int x = 0;                                         //@ begin
    for (int i = 0; i < coins.length; i += 2) {
      x ^= coins[i];                                   //@ take
    }
    return x != 0;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canLenaWin(const vector<int>& coins) {
  int x = 0;                                           //@ begin
  for (size_t i = 0; i < coins.size(); i += 2) {
    x ^= coins[i];                                     //@ take
  }
  return x != 0;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes every step for a pile',
      js: `
function canLenaWin(coins) {
  let x = 0;
  for (const c of coins) x ^= c;
  return x !== 0;
}
`,
    },
    {
      name: 'Counts the even steps instead of the odd ones',
      js: `
function canLenaWin(coins) {
  let x = 0;
  for (let i = 1; i < coins.length; i += 2) x ^= coins[i];
  return x !== 0;
}
`,
    },
    {
      name: 'Counts how many single steps all coins have to go',
      js: `
function canLenaWin(coins) {
  let ways = 0;
  for (let i = 0; i < coins.length; i++) ways += (i + 1) * coins[i];
  return ways % 2 === 1;
}
`,
    },
    {
      name: 'Compares only step 1 with step 3',
      js: `
function canLenaWin(coins) {
  return coins[0] !== (coins[2] ?? 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking every step for a pile', text: 'Coins that leave a pile are gone, but coins that leave step 2 lie on step 1 afterwards. There the other child picks them up again and undoes the move. So step 2 does not count, because its coins go to step 1, which does.', wrong: 'Takes every step for a pile', shows: { coins: [0, 3] } },
    { title: 'Starting with the wrong step', text: 'In the array step 1 has the index 0. So the odd steps are the entries with an even index. If in doubt, think of a single coin on step 1: Lena puts it on the street and has won, so this step has to count.', wrong: 'Counts the even steps instead of the odd ones', shows: { coins: [1] } },
    { title: 'Counting single steps, odd or even', text: 'If each turn moved one coin only, the number of turns would be fixed, and odd or even would decide. But several coins can go together, and so the children can change how long the game lasts.', wrong: 'Counts how many single steps all coins have to go', shows: { coins: [0, 0, 2] } },
    { title: 'Stopping at the first pattern', text: 'With up to 4 steps a staircase is lost exactly if steps 1 and 3 hold the same. From step 5 on that is not enough: with 1, 2 and 3 coins on steps 1, 3 and 5 Lena loses as well.', wrong: 'Compares only step 1 with step 3', shows: { coins: [1, 0, 2, 0, 3] } },
  ],
  questions: [
    { q: 'How does Lena find a good move?', a: 'XOR the odd steps into x. Then look for an odd step whose number becomes smaller by `^ x`, and carry the difference down. With 2, 2 and 1 coins x is `10 ^ 01 = 11`. Step 1 becomes `10 ^ 11 = 01`, so 1 coin of the 2 goes to the street.' },
    { q: 'Do a million coins on step 2 change anything?', a: 'Not for the question who wins. The game only gets longer. Each time somebody brings some of them to step 1, the other child puts these on the street, and everything is as before.' },
    { q: 'What if whoever moves the last coin loses?', a: 'Then the odd steps are piles in the game in which the last stone loses. The rule stays the same as long as some odd step holds at least 2 coins. If all of them hold 0 or 1, the answer is turned round.' },
    { q: 'How do I see which steps count if they are numbered differently?', a: 'Ask how many moves a coin needs until it is out of the game. From step 1 it needs one, from step 2 two. Those with an odd number count, whatever the steps are called.' },
    { q: 'How long can a game last?', a: 'At most as many turns as all coins together have steps to go, if only one coin is moved each time. For 2, 2 and 1 that is 2 · 1 + 2 · 2 + 1 · 3 = 9 turns.' },
  ],
  related: ['piles-of-stones', 'last-stone-loses', 'piles-with-allowed-moves', 'which-first-move-wins'],
}
