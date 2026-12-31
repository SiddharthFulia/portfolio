const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const sorted = (stacks) => [...stacks].sort((a, b) => a - b)
const logs = (n) => (n === 1 ? '1 log' : `${n} logs`)
const xorOf = (stacks) => stacks.reduce((x, s) => x ^ s, 0)
const largeOf = (stacks) => stacks.flatMap((s, i) => (s > 1 ? [i] : []))
// The groups of 1, 2, 4, … that a stack is made of, largest first
const groupsOf = (s) => { const out = []; for (let g = 536870912; g; g >>= 1) if (s & g) out.push(g); return out }
// Stacks of up to 7 logs are drawn log by log, larger ones as numbers. look(row, place, group) gives the tone of a cell.
const pile = (stacks, look = () => '', { groups = false, high = Math.max(...stacks) } = {}) => {
  const small = high <= 7, tone = {}
  const rows = stacks.map((s) => (groups ? groupsOf(s).flatMap((g) => (small ? Array(g).fill(g) : [g])) : small ? Array(s).fill('') : s ? [s] : []))
  rows.forEach((row, r) => row.forEach((g, c) => { const t = look(r, c, g, small); if (t) (tone[t] ??= []).push([r, c]) }))
  return { rows, left: stacks.map(String), tone }
}

export default {
  rank: 770,
  title: 'The last stone loses',
  known: ['Misère Nim'],
  also: ['misere nim', 'nim where the last one loses', 'nim game last stone loses', 'game with rows of 1 3 5 7 matches'],
  level: 'medium',
  tags: ['game theory', 'bit tricks', 'memoization', 'recursion'],
  topics: [],
  about: 'Two players take turns with piles of stones, any number from one pile. Whoever has to take the last one loses. Who wins?',

  task: [
    'You and a friend are snowed in at a mountain hut. Firewood lies beside the stove, and `stacks` says how many logs are in each stack. You take turns. In a turn you choose one stack and burn as many logs of it as you like, at least one and at most all of them.',
    'Whoever burns the **last log of all** has to go out into the snow for new wood. You begin, and both of you play as well as possible. Return true if you can make sure that your friend has to go, otherwise false.',
  ],
  call: {
    name: 'canLeaveTheLast',
    takes: { stacks: { type: 'int[]', label: 'Logs in the stacks', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 4 } },
    gives: 'bool',
  },
  examples: [
    { in: { stacks: [1, 3, 4] }, out: true, why: 'Burn 2 of the 4 logs. From 1, 3 and 2 you have a good answer to every move, and at the end a single log is left for your friend.' },
    { in: { stacks: [1, 1, 1] }, out: false, why: 'Each turn burns exactly one log. So you burn the first one and the third one, and the third is the last.' },
    { in: { stacks: [3, 3] }, out: false, why: 'Whatever you burn in one stack, your friend has a good answer in the other. If the last log were a good one, you would lose here too.' },
    { in: { stacks: [1, 1, 5] }, out: true, why: 'Burn 4 of the 5 logs. Three single logs are left. Your friend burns the first and the last of them.' },
  ],
  limits: [
    { is: '1 to 100,000 stacks', so: 'Trying all moves is out of the question. One walk over the stacks has to be enough.' },
    { is: '1 to 1,000,000,000 logs in each', so: 'You cannot even try all the moves in a single stack. 30 digits in base two are enough for each number.' },
  ],
  hints: [
    'Begin with single logs only. Who burns the last one if there are two stacks of one log each? And if there are three?',
    'Now two single logs and one stack of five. What can you make of the five so that your friend burns the last log?',
    'Suppose the last log were a good one, and you know how to play that game. How long can you play in the same way here? At which moment do you have to think of the new rule for the first time?',
  ],
  asks: {
    views: { wood: { type: 'grid', label: 'the logs in each stack' } },
    *steps({ stacks }) {
      const draw = (say, look, now = stacks) => ({ say, wood: pile(now, look, { high: 4 }) })
      yield draw('Three stacks with 1, 3 and 4 logs. You and your friend take turns, and you begin.')
      yield draw('In a turn you burn logs of one stack only, but as many as you like. Here these are 2 of the 4.', (r, c) => (r === 2 && c > 1 ? 'now' : ''))
      yield draw('Burning logs of two stacks in one turn is not allowed.', (r, c) => ((r === 1 && c === 2) || (r === 2 && c === 3) ? 'bad' : ''))
      yield draw('If this one log is left and it is your turn, you have to burn it. Then you go out into the snow, so you have lost.', () => 'bad', [1, 0, 0])
      yield draw('Can you make sure that your friend burns the last log, however well they play? With 1, 3 and 4 you can. Return true.')
    },
  },
  cases: [
    { name: 'One single log', in: { stacks: [1] } },
    { name: 'One stack of 536,870,912', in: { stacks: [536870912] } },
    { name: 'Two single logs', in: { stacks: [1, 1] } },
    { name: 'One log and one large stack', in: { stacks: [6, 1] } },
    { name: 'The rows 1, 3, 5 and 7', in: { stacks: [1, 3, 5, 7] } },
    { name: 'Two and two', in: { stacks: [2, 2] } },
    { name: 'Two pairs, and one log too many', in: { stacks: [1, 2, 2] } },
    { name: 'Thirty-one single logs', in: { stacks: Array(31).fill(1) } },
    { name: 'Three stacks of two', in: { stacks: [2, 2, 2] } },
  ],
  large: [20, 100000],
  random(r, size) {
    const n = size ?? r.int(1, 4)
    if (size) { const stacks = r.ints(n, 1, 536870911), rest = xorOf(stacks.slice(1)); if (rest) stacks[0] = rest; if (r.chance(0.5)) stacks[1] ^= 2 ** r.int(1, 28); return { stacks: stacks.map((x) => x || 3) } }
    if (r.chance(0.3)) return { stacks: Array(n).fill(1) }
    const stacks = r.ints(n, 1, 6), rest = xorOf(stacks.slice(1))
    if (rest && r.chance(0.4)) stacks[0] = rest
    return { stacks }
  },
  worst: (n) => ({ stacks: Array.from({ length: n }, (_, i) => 1000000000 - (i >> 1)) }),

  approaches: [
    {
      id: 'try-every-move',
      name: 'Try every move and write down who wins',
      time: 'O(n · pⁿ⁺¹)', space: 'O(pⁿ)',
      cost: 'With n stacks of up to p logs there are about pⁿ positions, and from each one up to n · p moves. For 1, 3 and 4 it looks at 22 positions, for five stacks of 30 logs at hundreds of thousands.',
      idea: [
        'A position is what lies beside the stove. It is **won** if the one whose turn it is can leave the last log to the other. If not, it is **lost**.',
        'If no log is left at all, the position is won: the other one has just burnt the last log and has to go. In the usual game, in which the last log is a good one, this would be the other way round. No other line of the code changes.',
        'From any other position try each move. One move to a lost position is enough, because then the other one stands before it: this position is won. If every move leaves a won one, it is lost. Write each result down, because many ways lead to the same position. Sort the stacks for that, so that 4, 1 and 1, 4 are the same.',
      ],
      right: 'Each move burns something, so every game comes to its end, and there the result is certain. All other results follow from positions with fewer logs. No move is left out, and nobody is expected to make a mistake.',
      use: 'For a few small stacks, and to test a faster solution. The list of lost positions also shows what to look for next.',
      views: { position: { type: 'grid', label: 'a position, orange is burnt' }, lost: { type: 'set', label: 'lost positions so far' } },
      *steps({ stacks }) {
        const known = new Map(), told = [], lost = [], name = (p) => p.filter(Boolean).join('+'), high = Math.max(...stacks), begin = sorted(stacks)
        const draw = (at, say, position, look, tone = {}) => ({ at, say, vars: { found: known.size }, position: pile(position, look, { high }), lost: { cells: lost, tone } })
        yield draw('begin', `Is ${name(begin)} won or lost for the one whose turn it is? That depends on all that can follow, down to the last log. found counts the results.`, begin)
        const line = (list) => draw('won', list.length > 1
          ? `${spoken(list.map((x) => name(x.position)))}: from each of them one move leaves ${list[0].next}, and that is lost for the other one. So they are won.`
          : `${name(list[0].position)}: burn ${list[0].left ? `${list[0].size - list[0].left} of the ${list[0].size}` : list[0].size > 1 ? `the whole stack of ${list[0].size}` : 'a single log'}. That leaves ${list[0].next}, which is lost for the other one. So this one is won.`,
        list[0].position, (r, c, g, small) => (r === list[0].row && (!small || c >= list[0].left) ? 'now' : ''), { pair: [list[0].next] })
        function* tell() { if (told.length) yield line(told.splice(0)) }
        function* visit(position) {
          const key = name(position)
          if (known.has(key)) return known.get(key)
          if (!key) {
            known.set(key, true)
            yield draw('empty', 'No log is left: the other one has just burnt the last one and has to go. So this position is won.', position)
            return true
          }
          const after = new Set()
          for (const row of position.keys()) for (let left = 0; left < position[row]; left++) {
            const next = sorted(position.map((s, j) => (j === row ? left : s)))
            after.add(name(next))
            if (yield* visit(next)) continue
            known.set(key, true)
            if (told.length && (told[0].next !== name(next) || told.length === 4)) yield* tell()
            told.push({ position, row, left, size: position[row], next: name(next) })
            return true
          }
          yield* tell()
          known.set(key, false); lost.push(key)
          const all = [...after].filter(Boolean)
          yield draw('lost', !all.length ? '1: this log has to be burnt, and it is the last one. So 1 is lost.'
            : `${key}: the moves leave ${all.length > 5 ? `${all.length} positions, such as ${spoken(all.slice(0, 2))}` : spoken(all, 'or')}. ${all.length > 1 ? 'All of them are' : 'That is'} won for the other one. So ${key} is lost.`, position, () => 'bad', { bad: [key] })
          return false
        }
        const answer = yield* visit(begin)
        yield* tell()
        const single = lost.filter((k) => !/[^1+]/.test(k)), more = lost.filter((k) => /[^1+]/.test(k))
        yield draw('end', more.length
          ? `So return ${answer}. ${more.length > 3 ? `${more.length} of the lost ones` : spoken(more)} would be lost as well if the last log were a good one. Only where all logs are single something has changed.`
          : `So return ${answer}. ${single.length > 1 ? 'With nothing but single logs, an odd number of them is lost.' : 'A single log is the only lost position here.'}`, begin, undefined, { pair: more, now: single })
        return answer
      },
      code: {
        python: `
def can_leave_the_last(stacks):
    known = {}

    def won(position):
        if position[-1] == 0:
            return True                                #@ empty
        if position in known:
            return known[position]
        for i, size in enumerate(position):
            for left in range(size):
                rest = position[:i] + (left,) + position[i + 1:]
                if not won(tuple(sorted(rest))):
                    known[position] = True             #@ won
                    return True
        known[position] = False                        #@ lost
        return False

    return won(tuple(sorted(stacks)))                  #@ begin end
`,
        js: `
function canLeaveTheLast(stacks) {
  const known = new Map();

  function won(position) {
    position.sort((a, b) => a - b);
    if (position[position.length - 1] === 0) return true;   //@ empty
    const key = position.join(' ');
    if (known.has(key)) return known.get(key);
    for (let i = 0; i < position.length; i++) {
      for (let left = 0; left < position[i]; left++) {
        const rest = [...position];
        rest[i] = left;
        if (!won(rest)) {
          known.set(key, true);                        //@ won
          return true;
        }
      }
    }
    known.set(key, false);                             //@ lost
    return false;
  }

  return won([...stacks]);                             //@ begin end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canLeaveTheLast(int[] stacks) {
    return won(stacks.clone(), new HashMap<>());       //@ begin end
  }

  static boolean won(int[] position, Map<String, Boolean> known) {
    Arrays.sort(position);
    if (position[position.length - 1] == 0) return true;   //@ empty
    String key = Arrays.toString(position);
    if (known.containsKey(key)) return known.get(key);
    for (int i = 0; i < position.length; i++) {
      for (int left = 0; left < position[i]; left++) {
        int[] rest = position.clone();
        rest[i] = left;
        if (!won(rest, known)) {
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
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

bool won(vector<int> position, map<vector<int>, bool>& known) {
  sort(position.begin(), position.end());
  if (position.back() == 0) return true;               //@ empty
  auto found = known.find(position);
  if (found != known.end()) return found->second;
  for (size_t i = 0; i < position.size(); i++) {
    for (int left = 0; left < position[i]; left++) {
      vector<int> rest = position;
      rest[i] = left;
      if (!won(rest, known)) {
        known[position] = true;                        //@ won
        return true;
      }
    }
  }
  known[position] = false;                             //@ lost
  return false;
}

bool canLeaveTheLast(const vector<int>& stacks) {
  map<vector<int>, bool> known;
  return won(stacks, known);                           //@ begin end
}
`,
      },
    },
    {
      id: 'pairs-until-one-large-stack',
      name: 'Make pairs until one large stack is left',
      time: 'O(n · b)', space: 'O(1)',
      cost: 'One walk over the stacks for each group size. Up to a billion there are 30 sizes, that is what b stands for.',
      idea: [
        'First the usual game, in which the last log is a good one. Split each stack into groups of 1, 2, 4, 8 and so on, each size at most once: 3 is 2 + 1. If every size comes up in an even number of stacks, each group has a partner. Then any move breaks a pair, and the answer to it can mend all pairs again. Whoever leaves pairs each time wins.',
        'Play just like that here, as long as there are at least two **large** stacks, those with more than one log. At some time only one of them is left, and then it is always the turn of the player who makes the pairs.',
        'This player now has a free choice: burn the large stack down to one log, or burn it whole. One of the two leaves an **odd** number of single logs. From then on each turn burns one log, and the other one gets the last.',
      ],
      right: [
        'Why does the last large stack come to the player who makes the pairs? Its largest group is at least 2, and no other stack has one like it. So this group is alone, and a player who leaves nothing but pairs never leaves such a position behind.',
        'And why can pairs always be mended? Take the largest size that is alone, and a stack that has it. Burn this group. Smaller groups may be added or taken out as needed, because all smaller sizes together are less than the group that went: 2 + 1 is less than 4.',
      ],
      use: 'To really win the game at the table, and to see why the short way below is right.',
      growth: false,
      views: { wood: { type: 'grid', label: 'each log shows the size of its group' } },
      *steps({ stacks }) {
        const n = stacks.length, high = Math.max(...stacks), large = largeOf(stacks).length
        const draw = (at, say, now, look, vars = {}) => ({ at, say, vars, wood: pile(now, look, { groups: true, high }) })
        if (!large) {
          yield draw('none', n === 1 ? 'There is only one single log, and it is your turn.' : `There are only single logs, ${n} of them. So each turn burns exactly one, and there is nothing to choose.`, stacks, undefined, { large })
          yield draw('singles', n === 1 ? 'So you have to burn it, and it is the last one. Return false.' : `You burn the first, your friend the second, and so on. ${n} is ${n % 2 ? 'odd, so the last one is yours. Return false' : 'even, so the last one is for your friend. Return true'}.`, stacks, (r) => (n % 2 === r % 2 ? 'gone' : n % 2 ? 'bad' : 'good'), { large })
          return n % 2 === 0
        }
        const mixed = stacks.find((s) => groupsOf(s).length > 1)
        yield draw('large', `${large === 1 ? '1 stack is' : `${large} stacks are`} large: more than one log. So for now play the usual game: split the stacks into groups of 1, 2, 4 and so on${mixed ? `, ${mixed} into ${groupsOf(mixed).join(' + ')}` : ''}. Which have a partner?`, stacks, undefined, { large })
        let alone = 0
        for (let size = groupsOf(high)[0]; size && !alone; size >>= 1) {
          const has = stacks.filter((s) => s & size)
          if (has.length % 2) alone = size
          yield draw(alone ? ['check', 'alone'] : 'check', `Groups of ${size}: ${!has.length ? 'there are none.' : `${has.length === 1 ? `only in the stack of ${has[0]}` : `in the stacks of ${spoken(has)}`}. ${alone ? `${has.length === 1 ? 'It has no partner' : `${has.length} is odd, so one has no partner`}. One group alone is enough: you can win. Let us see how.` : 'They are partners.'}`}`, stacks, (r, c, g) => (g === size ? (alone ? 'bad' : 'pair') : ''), { large, size, count: has.length })
        }
        const you = alone > 0
        const win = you ? { I: 'You', burn: 'burn', my: 'your turn', other: 'your friend', has: 'has', Other: 'Your friend', burns: 'burns' } : { I: 'Your friend', burn: 'burns', my: 'the turn of your friend', other: 'you', has: 'have', Other: 'You', burns: 'burn' }
        if (!you) yield draw('paired', 'Every group has a partner. Any move breaks a pair, and your friend can mend it each time. So you lose. Let us see how.', stacks, () => 'pair')
        // The game to the end. The winner mends the pairs, the loser burns the largest stack each time.
        let now = [...stacks], turn = you, moves = 0
        const change = (i, left) => now.map((s, j) => (j === i ? left : s))
        for (; !turn || largeOf(now).length > 1; turn = !turn, moves++) {
          const x = xorOf(now), i = x ? now.findIndex((s) => (s ^ x) < s) : now.indexOf(Math.max(...now)), left = x ? now[i] ^ x : 0, whole = `the whole stack of ${now[i]}`, part = `${now[i] - left} of the ${now[i]}`
          const before = now
          now = change(i, left)
          yield turn
            ? draw([], moves ? `${win.I} ${win.burn} ${left ? part : whole}, and every group has a partner again.` : `Take from the stack with this group: burn ${left ? `${part}, and ${left} ${left > 1 ? 'stay' : 'stays'}` : 'all of it'}. Now every group has a partner, and your friend has to break a pair.`, now, () => 'pair')
            : draw([], `Say ${win.other} ${win.burns} ${whole}.`, before, (q) => (q === i ? 'gone' : ''))
        }
        const i = largeOf(now)[0], from = now[i], big = groupsOf(from)[0], ones = now.filter((s) => s === 1).length, usual = change(i, ones % 2), odd = change(i, 1 - (ones % 2)), least = ones + 1 - (ones % 2)
        yield draw([], moves
          ? `Only one large stack is left, and it is ${win.my}. That is always so: its group of ${big} has no partner, and ${you ? 'you leave' : 'your friend leaves'} nothing but pairs behind.`
          : 'There is only one large stack, and it is your turn. So the choice is yours at once.', now, (r, c, g) => (r === i ? (g === big ? 'now' : '') : ''))
        const they = you ? 'you' : 'your friend', twice = ones + (ones % 2)
        yield draw([], `If the last log were a good one, ${they} would now ${twice ? `leave ${twice === 2 ? '1 and 1' : `${twice} single logs`}. Then ${win.other} ${win.burns} the first of them, and the last one is ${you ? 'yours' : 'theirs'}` : 'burn this stack whole and get it'}. Here that is bad.`, usual, () => 'bad')
        yield draw([], `So ${they} ${win.burn} ${ones % 2 ? 'this stack whole' : `${from - 1} of the ${from}`}, and an odd number of single logs is left: ${least}. ${least === 1 ? `${win.Other} ${win.has} to burn it` : `The last of them is for ${win.other}`}. Return ${you}.`, odd, () => 'good')
        return you
      },
      code: {
        python: `
def can_leave_the_last(stacks):
    large = 0
    for logs in stacks:
        if logs > 1:
            large += 1                                 #@ large
    if large == 0:                                     #@ none
        return len(stacks) % 2 == 0                    #@ singles
    size = 1 << 29
    while size > 0:
        count = 0
        for logs in stacks:
            if logs & size:
                count += 1
        if count % 2 == 1:                             #@ check
            return True                                #@ alone
        size //= 2
    return False                                       #@ paired
`,
        js: `
function canLeaveTheLast(stacks) {
  let large = 0;
  for (const logs of stacks) {
    if (logs > 1) large++;                             //@ large
  }
  if (large === 0) {                                   //@ none
    return stacks.length % 2 === 0;                    //@ singles
  }
  for (let size = 1 << 29; size > 0; size >>= 1) {
    let count = 0;
    for (const logs of stacks) {
      if (logs & size) count++;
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
  static boolean canLeaveTheLast(int[] stacks) {
    int large = 0;
    for (int logs : stacks) {
      if (logs > 1) large++;                           //@ large
    }
    if (large == 0) {                                  //@ none
      return stacks.length % 2 == 0;                   //@ singles
    }
    for (int size = 1 << 29; size > 0; size >>= 1) {
      int count = 0;
      for (int logs : stacks) {
        if ((logs & size) != 0) count++;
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

bool canLeaveTheLast(const vector<int>& stacks) {
  int large = 0;
  for (int logs : stacks) {
    if (logs > 1) large++;                             //@ large
  }
  if (large == 0) {                                    //@ none
    return stacks.size() % 2 == 0;                     //@ singles
  }
  for (int size = 1 << 29; size > 0; size >>= 1) {
    int number = 0;
    for (int logs : stacks) {
      if (logs & size) number++;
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
      id: 'xor-with-one-exception',
      name: 'XOR of all stacks, with one exception',
      time: 'O(n)', space: 'O(1)',
      cost: 'One XOR and one comparison for each stack. All group sizes are handled at the same time, since the digits of a number are worked on together.',
      idea: [
        'The groups are the digits of a number in base two: 3 is 011, one group of 2 and one of 1. The operation XOR, written `^`, compares two numbers digit by digit. Equal digits give 0, different ones give 1. So two groups that are partners cancel, and a group that is alone stays.',
        'XOR all stacks into `x`. As long as there is a large stack, the usual rule holds: whoever has to move wins exactly if `x` is not 0.',
        'With nothing but single logs, `x` is 1 for an odd number of them and 0 for an even one. Here an odd number is lost. So in this one case the answer is **turned round**.',
      ],
      right: 'A digit of `x` is 1 exactly if an odd number of stacks has this group. So `x` is 0 exactly if every group has a partner, and that is the question of the way above. If a large stack is there, somebody has the choice at its end, and it is the one who makes the pairs. If none is there, nobody ever has a choice, and only odd or even counts.',
      use: 'Always. The line that counts is the last one: forget it, and only games of single logs go wrong.',
      views: { digits: { type: 'grid', label: 'stacks in base two, last line: x so far' }, rule: { type: 'grid', label: 'who has to move now has' } },
      *steps({ stacks }) {
        const sizes = [1], n = stacks.length
        while (sizes[0] * 2 <= Math.max(...stacks)) sizes.unshift(sizes[0] * 2)
        const bits = (x) => sizes.map((s) => (x & s ? 1 : 0)), two = (x) => bits(x).join('')
        let x = 0, large = false
        const draw = (at, say, tone, done, cell) => ({
          at, say, vars: { x, large },
          digits: { rows: [...stacks.map((s, r) => (r < done ? bits(s) : sizes.map(() => ''))), bits(x)], top: sizes.length < 8 ? sizes.map(String) : undefined, left: [...stacks.map(String), 'x'], tone },
          rule: { rows: [['lost', 'won'], ['won', 'lost']], top: ['x = 0', 'x ≠ 0'], left: ['a large stack', 'only singles'], tone: cell ? { [cell[0] === cell[1] ? 'bad' : 'good']: [cell] } : {} },
        })
        const all = (r) => sizes.map((_, c) => [r, c])
        yield draw('begin', 'x collects the groups that have no partner so far. At the start it is 0. large will say whether some stack has more than one log.', { now: all(n) }, 0)
        for (const [r, s] of stacks.entries()) {
          const before = x, was = large
          x ^= s
          large ||= s > 1
          const pairs = groupsOf(before & s), alone = groupsOf(s & ~before)
          yield draw(large && !was ? ['take', 'large'] : 'take', `${two(before)} ^ ${two(s)} = ${two(x)}. ${pairs.length ? `The ${spoken(pairs)} of this stack ${pairs.length > 1 ? 'find partners and cancel' : 'finds a partner and cancels'}. ` : ''}${alone.length ? `The ${spoken(alone)} ${alone.length > 1 ? 'are' : 'is'} alone so far. ` : ''}${large && !was ? `${s} is more than one log, so large is true.` : ''}`.trim(), { pair: all(r), now: all(n) }, r + 1)
        }
        yield large
          ? draw('usual', `There is a large stack, so the usual rule holds. x is ${two(x)}, ${x ? 'not 0: something is alone, and you can win. Return true' : 'which is 0: every group has a partner, and you lose. Return false'}.`, { [x ? 'good' : 'bad']: all(n) }, n, [0, x ? 1 : 0])
          : draw('singles', `There are only single logs, so the rule is turned round. x is ${x}, so their number is ${x ? 'odd, and the last one is yours. Return false' : 'even, and the last one is for your friend. Return true'}.`, { [x ? 'bad' : 'good']: all(n) }, n, [1, x ? 1 : 0])
        return large ? x !== 0 : x === 0
      },
      code: {
        python: `
def can_leave_the_last(stacks):
    x = 0
    large = False                                      #@ begin
    for logs in stacks:
        x ^= logs                                      #@ take
        if logs > 1:
            large = True                               #@ large
    if large:
        return x != 0                                  #@ usual
    return x == 0                                      #@ singles
`,
        js: `
function canLeaveTheLast(stacks) {
  let x = 0;
  let large = false;                                   //@ begin
  for (const logs of stacks) {
    x ^= logs;                                         //@ take
    if (logs > 1) large = true;                        //@ large
  }
  if (large) return x !== 0;                           //@ usual
  return x === 0;                                      //@ singles
}
`,
        java: `
class Solution {
  static boolean canLeaveTheLast(int[] stacks) {
    int x = 0;
    boolean large = false;                             //@ begin
    for (int logs : stacks) {
      x ^= logs;                                       //@ take
      if (logs > 1) large = true;                      //@ large
    }
    if (large) return x != 0;                          //@ usual
    return x == 0;                                     //@ singles
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canLeaveTheLast(const vector<int>& stacks) {
  int x = 0;
  bool large = false;                                  //@ begin
  for (int logs : stacks) {
    x ^= logs;                                         //@ take
    if (logs > 1) large = true;                        //@ large
  }
  if (large) return x != 0;                            //@ usual
  return x == 0;                                       //@ singles
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Plays as if the last log were a good one',
      js: `
function canLeaveTheLast(stacks) {
  let x = 0;
  for (const s of stacks) x ^= s;
  return x !== 0;
}
`,
    },
    {
      name: 'Turns the answer of the usual game round everywhere',
      js: `
function canLeaveTheLast(stacks) {
  let x = 0;
  for (const s of stacks) x ^= s;
  return x === 0;
}
`,
    },
    {
      name: 'Burns the last large stack whole in any case',
      js: `
function canLeaveTheLast(stacks) {
  const large = stacks.filter((s) => s > 1).length;
  if (large === 0) return stacks.length % 2 === 0;
  if (large === 1) return stacks.length % 2 === 0;
  let x = 0;
  for (const s of stacks) x ^= s;
  return x !== 0;
}
`,
    },
    {
      name: 'Goes by the number of stacks only',
      js: `
function canLeaveTheLast(stacks) {
  return stacks.length % 2 === 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Playing as usual to the very end', text: 'The usual rule is right as long as a large stack is there. With 1 and 1 it says that you lose. But you burn one log and your friend burns the last one.', wrong: 'Plays as if the last log were a good one', shows: { stacks: [1, 1] } },
    { title: 'Turning the answer round everywhere', text: 'If the last log is bad now, everything seems to be the other way round. It is not: with 2 and 2 you lose under both rules. Whatever you burn, your friend can leave a single log.', wrong: 'Turns the answer of the usual game round everywhere', shows: { stacks: [2, 2] } },
    { title: 'Burning the large stack whole each time', text: 'With 1, 1 and 4 that would leave two single logs, and the last one would be yours. Leave one log of the 4, then there are three. A stack of 5 alone is won in the same way.', wrong: 'Burns the last large stack whole in any case', shows: { stacks: [1, 1, 4] } },
    { title: 'Counting the stacks and not the logs', text: 'Odd or even decides only if nobody has a choice, and that is so with single logs. As soon as a stack has two logs, somebody can change who comes last.', wrong: 'Goes by the number of stacks only', shows: { stacks: [5] } },
  ],
  questions: [
    { q: 'How do I find the first move?', a: 'With two or more large stacks: XOR all of them to x, find a stack s for which `s ^ x` is smaller than s, and leave `s ^ x` logs in it. With one large stack: leave 1 or 0 logs of it, so that the number of single logs is odd.' },
    { q: 'Is this the old game with rows of 1, 3, 5 and 7 matches?', a: 'Yes, it is often played with these rows, and whoever takes the last match loses. 1 ^ 3 ^ 5 ^ 7 is 0, so the one who begins loses against good play. Let your friend begin.' },
    { q: 'Why does the new rule change so little?', a: 'Because the moves that decide the game are made while large stacks are there. The player who makes the pairs gets the last choice, and with it can make the number of single logs odd or even, whatever the rule asks for.' },
    { q: 'Does this work for every game in which the last move loses?', a: 'No. In piles of stones there is always a pile of one or none to go down to. In games with other moves the bad last move can change nearly all positions, and for many of them no short rule is known. Then the list of won and lost positions still helps.' },
    { q: 'What does the word misère mean here?', a: 'It is the French word for misery, and card players use it for a game in which one wants to win nothing. A game is played misère if whoever makes the last move loses.' },
  ],
  related: ['piles-of-stones', 'which-first-move-wins', 'take-one-to-k-stones'],
}
