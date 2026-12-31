const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const sorted = (planks) => [...planks].sort((a, b) => a - b)
const stones = (n) => (n === 1 ? '1 stone' : `${n} stones`)
const unique = (xs) => [...new Set(xs)]
// The number of each length: the smallest one that no cut leads to
const numbersOf = (longest, cuts) => {
  const number = []
  for (let length = 0; length <= longest; length++) {
    const reached = new Set(cuts.filter((c) => c <= length).map((c) => number[length - c]))
    number[length] = 0
    while (reached.has(number[length])) number[length]++
  }
  return number
}
const xorOf = (xs) => xs.reduce((x, y) => x ^ y, 0)
// A cut after which the numbers cancel: which plank, and how much comes off
const goodCut = (planks, cuts, number) => {
  const x = xorOf(planks.map((p) => number[p]))
  for (const [i, p] of planks.entries()) for (const cut of cuts) if (x && cut <= p && number[p - cut] === (number[p] ^ x)) return { i, cut }
  return null
}
const ROWS = 12 // so many lengths are drawn, for longer planks the last ones

export default {
  rank: 595,
  title: 'Piles with a list of allowed moves',
  known: ['Sprague-Grundy theorem', 'mex'],
  also: ['grundy numbers', 'nimbers', 'subtraction game with several piles', 'minimum excluded value', 'nim with a set of moves'],
  level: 'hard',
  tags: ['game theory', 'dynamic programming', 'bit tricks', 'memoization'],
  topics: [],
  about: 'Only certain amounts may be taken from a pile, and whoever cannot move loses. Give each pile a number and find the winner.',

  task: [
    'Two joiners play a game after work. On the floor lie planks, and `planks` holds their lengths. In a turn you choose one plank and saw a piece off it. The piece must be as long as one of the numbers in `cuts`, and it goes into the stove. What is left of the plank stays in the game.',
    'They take turns, and whoever cannot saw off any piece has lost. That can happen while wood is still there: if only 2 and 3 are allowed, a plank of length 1 is of no use to anybody. Both play as well as possible. Return true if the one who begins wins, otherwise false.',
  ],
  call: {
    name: 'starterWins',
    takes: {
      planks: { type: 'int[]', label: 'Lengths of the planks', min: 0, max: 100000, least: 1, upTo: 100000, most: 4 },
      cuts: { type: 'int[]', label: 'Allowed pieces', min: 1, max: 100000, least: 1, upTo: 10, most: 3 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { planks: [5, 4, 2], cuts: [2, 3] }, out: true, why: 'Saw 2 off the 4. Now two planks of length 2 lie there, and a cut in one can be copied in the other. The 5 is used up after exactly two cuts, one for each.' },
    { in: { planks: [7, 3], cuts: [2, 3] }, out: false, why: 'The two planks are not equal, but they balance each other. Whatever the first one saws off, the second has a good answer.' },
    { in: { planks: [1, 4], cuts: [2, 5] }, out: false, why: 'Only the 4 can be sawn, and only by 2. After two cuts it is gone, and the first cannot move.' },
    { in: { planks: [4, 5, 6], cuts: [1, 3, 4] }, out: true, why: 'Saw 3 off the 5. The three planks 4, 2 and 6 are lost for the other one, although no two of them are equal.' },
  ],
  limits: [
    { is: '1 to 100,000 planks', so: 'The number of states of the floor grows with every plank. They can never all be looked at, so each plank has to be judged on its own.' },
    { is: 'Lengths from 0 to 100,000', so: 'Each length has to be judged only once, no matter how many planks have it.' },
    { is: '1 to 10 allowed pieces, each 1 to 100,000 long', so: 'From one length there are at most 10 ways on. A piece may be longer than every plank, then it is never used.' },
  ],
  hints: [
    'Take one plank only. For the cuts 2 and 3, write down for the lengths 0 to 9 whether the one to move wins. Then try 4 and 2 together. Do the two marks tell you who wins?',
    'Won and lost is too little to know about a plank. Put a pile of stones beside it, from which any number may be taken. How many stones does it need so that the one to move loses?',
    'If a plank of 4 can become one that balances 0 stones or one that balances 1 stone, how many stones does it balance itself?',
  ],
  asks: {
    views: { planks: { type: 'row', label: 'lengths of the planks', index: false }, cuts: { type: 'set', label: 'allowed pieces' } },
    *steps({ planks, cuts }) {
      const draw = (say, cells = planks, tone = {}, used = {}) => ({ say, planks: { cells, tone }, cuts: { cells: cuts, tone: used } })
      yield draw('Three planks with the lengths 5, 4 and 2. In a turn a piece of 2 or 3 is sawn off one of them.')
      yield draw('Here 3 comes off the 5, and a plank of 2 stays on the floor.', [2, 4, 2], { now: [0] }, { now: [3] })
      yield draw('Taking 1 off a plank is not allowed, and neither is taking the whole 4.', planks, { bad: [1] })
      yield draw('Now only lengths of 0 and 1 are left. Nothing can be sawn any more, so whoever has to move has lost.', [0, 1, 0], { gone: [0, 1, 2] })
      yield draw('Can the one who begins win with 5, 4 and 2, however well the other one plays? Yes, so the answer is true.')
    },
  },
  cases: [
    { name: 'Nothing can be sawn', in: { planks: [1, 0, 1], cuts: [2] } },
    { name: 'One plank that is lost', in: { planks: [5], cuts: [2, 3] } },
    { name: 'One plank that is won', in: { planks: [9], cuts: [2, 3] } },
    { name: 'Two equal planks', in: { planks: [4, 4], cuts: [1, 3, 4] } },
    { name: 'Lengths 5 and 2 with pieces of 1, 3, 4', in: { planks: [5, 2], cuts: [1, 3, 4] } },
    { name: 'The numbers are 1, 2 and 3', in: { planks: [3, 4, 5], cuts: [1, 3, 4] } },
    { name: 'All small pieces are allowed', in: { planks: [6, 3, 5], cuts: [1, 2, 3] } },
    { name: 'Pieces in falling order', in: { planks: [8, 5, 4], cuts: [5, 2] } },
    { name: 'As long as the piece', in: { planks: [100000, 99999, 100000, 100000], cuts: [100000] } },
  ],
  large: [20, 100000],
  random(r, n) {
    if (n) return { planks: r.ints(n, 0, n), cuts: r.shuffle(upTo(12).map((i) => i + 1)).slice(0, 10) }
    const cuts = r.shuffle([1, 2, 3, 4, 5]).slice(0, r.int(1, 3)), planks = r.ints(r.int(1, 3), 0, 8)
    return { planks, cuts }
  },
  worst: (n) => ({ planks: Array(n - 1).fill(n).concat(n - 3), cuts: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }),

  approaches: [
    {
      id: 'remember-every-floor',
      name: 'Try every cut, remember what lies there',
      time: 'O(n · k · pⁿ)', space: 'O(pⁿ)',
      cost: 'With n planks of up to p there are about pⁿ different floors, and from each one up to n · k cuts are tried, where k is the number of allowed pieces. For 5, 4, 2 it looks at 17 floors.',
      idea: [
        'Call what lies there a **floor**, for example 2, 4, 5. A floor is won if the one who has to move can force the win, and lost if not. If nothing can be sawn, it is lost, by the rule of the game.',
        'For every other floor try each cut. One cut to a lost floor is enough, because then the other one stands before it: this floor is won. If each cut leaves a won floor to the other, this one is lost.',
        'The order of the planks does not matter, so they are sorted. Each floor gets its mark once and is looked up from then on.',
      ],
      right: 'Every cut shortens a plank, so the game always comes to its end, and at the end the marks are known. All other floors get their marks from floors with less wood. No cut is left out and none of the two is expected to make a mistake.',
      use: 'For two or three short planks, or to test a faster solution. Each new plank multiplies the number of floors.',
      views: { floor: { type: 'row', label: 'planks on the floor, shortest first', index: false }, lost: { type: 'set', label: 'lost floors so far' } },
      *steps({ planks, cuts }) {
        const known = new Map(), lost = [], name = (floor) => floor.join(' ')
        const draw = (at, say, floor, tone = {}, look = '') => ({ at, say, vars: { floors: known.size }, floor: { cells: floor, tone }, lost: { cells: lost.map(name), tone: { [look === name(floor) ? 'bad' : 'good']: look ? [look] : [] } } })
        const start = sorted(planks)
        yield draw('begin', `Does the one who has to move win with ${spoken(start)}? That depends on every floor that can follow. floors counts those that have a mark.`, start)
        function* visit(floor) {
          const key = name(floor), reached = new Set()
          if (known.has(key)) return known.get(key)
          for (const [i, plank] of floor.entries()) for (const cut of cuts) {
            if (cut > plank) continue
            const next = sorted(floor.map((p, j) => (j === i ? p - cut : p)))
            reached.add(name(next))
            if (yield* visit(next)) continue
            known.set(key, true)
            yield draw(['cut', 'won'], `${key}: saw ${cut} off the ${plank}. That leaves ${name(next)}, and this is lost for the other one. So ${key} is won.`, floor, { now: [i] }, name(next))
            return true
          }
          known.set(key, false); lost.push(floor)
          const all = [...reached]
          yield draw('lost', !all.length ? `${key}: no piece can be sawn off. Whoever has to move here has lost.`
            : `${key}: ${all.length === 1 ? `every cut leads to ${all[0]}, and that is` : `the cuts lead to ${all.length > 3 ? `${all.length} floors, such as ${spoken(all.slice(0, 2))}` : spoken(all)}. All are`} won for the other one. So ${key} is lost.`, floor, { bad: upTo(floor.length) }, key)
          return false
        }
        const answer = yield* visit(start)
        yield draw('end', `${name(start)} is ${answer ? 'won' : 'lost'}, so return ${answer}. It took ${known.size} floor${known.size > 1 ? 's' : ''}, and with more and longer planks this number grows very fast.`, start)
        return answer
      },
      code: {
        python: `
def starter_wins(planks, cuts):
    known = {}

    def won(floor):
        if floor in known:
            return known[floor]
        known[floor] = False                           #@ lost
        for i, plank in enumerate(floor):
            for cut in cuts:
                if cut <= plank:
                    left = floor[:i] + (plank - cut,) + floor[i + 1:]   #@ cut
                    if not won(tuple(sorted(left))):   #@ won
                        known[floor] = True            #@ won
                        return True
        return False

    return won(tuple(sorted(planks)))                  #@ begin end
`,
        js: `
function starterWins(planks, cuts) {
  const known = new Map();

  function won(floor) {
    floor.sort((a, b) => a - b);
    const key = floor.join(' ');
    if (known.has(key)) return known.get(key);
    known.set(key, false);                             //@ lost
    for (let i = 0; i < floor.length; i++) {
      for (const cut of cuts) {
        if (cut > floor[i]) continue;
        const left = [...floor];
        left[i] -= cut;                                //@ cut
        if (!won(left)) {                              //@ won
          known.set(key, true);                        //@ won
          return true;
        }
      }
    }
    return false;
  }

  return won([...planks]);                             //@ begin end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean starterWins(int[] planks, int[] cuts) {
    return won(planks.clone(), cuts, new HashMap<>()); //@ begin end
  }

  static boolean won(int[] floor, int[] cuts, Map<String, Boolean> known) {
    Arrays.sort(floor);
    String key = Arrays.toString(floor);
    if (known.containsKey(key)) return known.get(key);
    known.put(key, false);                             //@ lost
    for (int i = 0; i < floor.length; i++) {
      for (int cut : cuts) {
        if (cut > floor[i]) continue;
        int[] left = floor.clone();
        left[i] -= cut;                                //@ cut
        if (!won(left, cuts, known)) {                 //@ won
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

bool won(vector<int> floor, const vector<int>& cuts, map<vector<int>, bool>& known) {
  sort(floor.begin(), floor.end());
  if (known.count(floor)) return known[floor];
  known[floor] = false;                                //@ lost
  for (size_t i = 0; i < floor.size(); i++) {
    for (int cut : cuts) {
      if (cut > floor[i]) continue;
      vector<int> left = floor;
      left[i] -= cut;                                  //@ cut
      if (!won(left, cuts, known)) {                   //@ won
        known[floor] = true;                           //@ won
        return true;
      }
    }
  }
  return false;
}

bool starterWins(const vector<int>& planks, const vector<int>& cuts) {
  map<vector<int>, bool> known;
  return won(planks, cuts, known);                     //@ begin end
}
`,
      },
    },
    {
      id: 'balance-with-stones',
      name: 'Find the pile of stones that balances a plank',
      time: 'O(p · k² + n)', space: 'O(p · k)',
      cost: 'p is the longest plank and k the number of allowed pieces. The table has p + 1 rows and k + 1 columns, and for each cell up to k cuts are tried. After that each of the n planks is read once.',
      idea: [
        'There is a game of this kind whose winner is easy to find: piles of stones from which **any** number may be taken. There the one to move loses exactly when the XOR of the piles is 0. If we knew a pile of stones for each plank, we could swap the planks for it.',
        'So put one plank and one pile side by side and play with both. A turn is a cut, or taking some of the stones. If the one who has to move loses there, the plank and the pile **balance**, just as two equal piles do.',
        'A table finds these pairs. Its rows are the lengths, its columns 0, 1, 2 … stones. A cut goes up in the same column, taking stones goes to the left in the same row. A cell is won if one of these moves ends on a lost cell. Each row has exactly one lost cell, and its column is the pile we look for.',
      ],
      right: 'Two lost cells in one row are not possible, because from the right one you could take stones and reach the left one. And one always comes: each cut can spoil only one column, so with k cuts one of the k + 1 columns is left. Why may a plank then be swapped for its pile? Who wins with the piles also wins with the planks. Taking stones down to a smaller number can be done by a cut as well, because the smaller columns are won only through cuts. And if a cut makes the number larger, the other one can cut it back at once.',
      use: 'To see where the numbers of the planks come from. It uses nothing but won and lost, so it works for any game in which both have the same moves.',
      growth: false,
      views: { table: { type: 'grid', label: 'row: plank length, column: stones beside it' }, swap: { type: 'grid', label: 'the planks, and the piles that balance them' } },
      *steps({ planks, cuts }) {
        const longest = Math.max(...planks), columns = cuts.length + 1, number = numbersOf(longest, cuts), first = Math.max(0, longest - ROWS + 1), lengths = upTo(longest + 1).slice(first)
        const known = first, swapped = planks.map(() => '')
        let told = 0
        const draw = (at, say, length, vars = {}, arrows = [], tone = {}) => {
          const seen = lengths.filter((l) => l <= length || l < known)
          const cell = (l, s) => (!seen.includes(l) ? '' : number[l] === s ? 'lost' : 'won')
          return {
            at, say, vars,
            table: { rows: lengths.map((l) => upTo(columns).map((s) => cell(l, s))), top: upTo(columns), left: lengths, tone: { good: seen.flatMap((l) => upTo(columns).filter((s) => s !== number[l]).map((s) => [l - first, s])), bad: seen.map((l) => [l - first, number[l]]) }, arrows },
            swap: { rows: [planks, [...swapped]], left: ['plank', 'stones'], tone },
          }
        }
        yield draw('begin', `A cell stands for one plank and one pile of stones, and nothing else. A turn is a cut or taking stones. Red will mean: whoever has to move there loses.`, first - 1)
        for (const length of lengths) {
          const g = number[length], can = cuts.filter((c) => c <= length), ways = upTo(g).map((s) => [s, can.find((c) => number[length - c] === s)])
          const arrows = ways.filter(([, c]) => length - c >= first).map(([s, c]) => [[length - first, s], [length - c - first, s]])
          yield draw(g ? ['cut', 'lost'] : 'lost', g
            ? `Length ${length}: ${ways.map(([s, c]) => `with ${stones(s)} cut ${c}`).join(', ')}, and you reach a red cell. With ${g} no move does. ${g < columns - 1 && !told++ ? `With more, take stones down to ${g}. ` : ''}So ${length} balances ${stones(g)}.`
            : can.length ? `Length ${length}: with 0 stones ${can.length > 1 ? `the cuts lead to ${spoken(unique(can.map((c) => length - c)))}` : `the only cut leads to ${length - can[0]}`}, and ${can.length > 1 ? 'those cells are' : 'that cell is'} won. So ${length} balances 0 stones.`
              : `Length ${length}: nothing can be sawn. With 0 stones there is no move at all, so that cell is lost. If stones are there, take them all and win.`, length, {}, arrows)
        }
        planks.forEach((p, i) => { swapped[i] = number[p] })
        const x = xorOf(swapped), best = goodCut(planks, cuts, number)
        yield draw('swap', `Now each plank is worth its pile: ${spoken(planks.slice(0, 4).map((p) => `${p} counts like ${stones(number[p])}`))}.`, longest, {}, [], { pair: upTo(planks.length).map((i) => [1, i]) })
        yield draw(['swap', 'end'], x
          ? `The XOR of the piles is ${x}, not 0, so return true. Saw ${best.cut} off the ${planks[best.i]}, and it balances ${stones(number[planks[best.i] - best.cut])}. ${planks.length > 1 && planks.length < 5 ? `Piles of ${spoken(planks.map((p, i) => number[i === best.i ? p - best.cut : p]))} cancel` : 'Then all piles cancel'}.`
          : `The XOR of the piles is 0. So the floor is lost for the one who begins, and the answer is false.`, longest, { x }, [], x ? { good: [[0, best.i], [1, best.i]] } : { bad: upTo(planks.length).map((i) => [1, i]) })
        return x !== 0
      },
      code: {
        python: `
def starter_wins(planks, cuts):
    longest, most = max(planks), len(cuts)
    lost = [[False] * (most + 1) for _ in range(longest + 1)]
    balances = [0] * (longest + 1)                     #@ begin
    for length in range(longest + 1):
        for stones in range(most + 1):
            by_stones = any(lost[length][:stones])
            by_cut = any(cut <= length and lost[length - cut][stones] for cut in cuts)   #@ cut
            if not by_stones and not by_cut:
                lost[length][stones] = True            #@ lost
                balances[length] = stones              #@ lost
    x = 0
    for plank in planks:
        x ^= balances[plank]                           #@ swap
    return x != 0                                      #@ end
`,
        js: `
function starterWins(planks, cuts) {
  let longest = 0;
  for (const plank of planks) longest = Math.max(longest, plank);
  const most = cuts.length, lost = [];
  const balances = Array(longest + 1).fill(0);         //@ begin
  for (let length = 0; length <= longest; length++) {
    lost.push(Array(most + 1).fill(false));
    for (let stones = 0; stones <= most; stones++) {
      let canWin = lost[length].includes(true);
      for (const cut of cuts) {
        if (cut <= length && lost[length - cut][stones]) canWin = true;   //@ cut
      }
      if (!canWin) {
        lost[length][stones] = true;                   //@ lost
        balances[length] = stones;                     //@ lost
      }
    }
  }
  let x = 0;
  for (const plank of planks) x ^= balances[plank];    //@ swap
  return x !== 0;                                      //@ end
}
`,
        java: `
class Solution {
  static boolean starterWins(int[] planks, int[] cuts) {
    int longest = 0, most = cuts.length;
    for (int plank : planks) longest = Math.max(longest, plank);
    boolean[][] lost = new boolean[longest + 1][most + 1];
    int[] balances = new int[longest + 1];             //@ begin
    for (int length = 0; length <= longest; length++) {
      boolean found = false;
      for (int stones = 0; stones <= most; stones++) {
        boolean canWin = found;
        for (int cut : cuts) {
          if (cut <= length && lost[length - cut][stones]) canWin = true;   //@ cut
        }
        if (!canWin) {
          lost[length][stones] = true;                 //@ lost
          balances[length] = stones;                   //@ lost
          found = true;
        }
      }
    }
    int x = 0;
    for (int plank : planks) x ^= balances[plank];     //@ swap
    return x != 0;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool starterWins(const vector<int>& planks, const vector<int>& cuts) {
  int longest = *max_element(planks.begin(), planks.end()), most = cuts.size();
  vector<vector<bool>> lost(longest + 1, vector<bool>(most + 1, false));
  vector<int> balances(longest + 1, 0);                //@ begin
  for (int length = 0; length <= longest; length++) {
    bool found = false;
    for (int stones = 0; stones <= most; stones++) {
      bool canWin = found;
      for (int cut : cuts) {
        if (cut <= length && lost[length - cut][stones]) canWin = true;   //@ cut
      }
      if (!canWin) {
        lost[length][stones] = true;                   //@ lost
        balances[length] = stones;                     //@ lost
        found = true;
      }
    }
  }
  int x = 0;
  for (int plank : planks) x ^= balances[plank];       //@ swap
  return x != 0;                                       //@ end
}
`,
      },
    },
    {
      id: 'smallest-missing-number',
      name: 'The smallest number that no cut leads to',
      time: 'O(p · k + n)', space: 'O(p)',
      cost: 'p is the longest plank, k the number of allowed pieces, n the number of planks. Each length looks at no more than k shorter ones, and its number is found in at most k + 1 tries.',
      idea: [
        'In the table with the stones only the red cell of each row counts, and it can be found without the table. A cut leads to a shorter plank, which has its red cell in some column. In exactly this column you can win by the cut. The first column that no cut reaches is the red one.',
        'So give each length a number: look at the numbers of the planks that the cuts lead to, and take the **smallest one that is missing**, counting from 0. If no cut is possible, nothing is there, and the smallest missing number is 0.',
        'In the end put the numbers of all planks together with XOR, written `^`: it compares them digit by digit in base two, and equal digits cancel. If the result is 0, all is balanced and the one who begins loses.',
      ],
      right: 'A plank with the number 2 can be cut to one with 0 and to one with 1, because both are there, but never to another 2, because that one is missing. So it can do all that a pile of 2 stones can do. Some cuts may lead to a larger number. That helps nobody: from a larger number there is always a cut back to 2. So the winner is the same as with piles of stones, and there the XOR decides.',
      use: 'For every game that falls into independent parts in which both have the same moves. Only the line that lists the moves changes.',
      growth: false,
      views: { lengths: { type: 'grid', label: 'every length and its number' }, reached: { type: 'set', label: 'numbers that a cut leads to' }, floor: { type: 'grid', label: 'the planks and their numbers' } },
      *steps({ planks, cuts }) {
        const longest = Math.max(...planks), number = numbersOf(longest, cuts), first = Math.max(0, longest - ROWS + 1), lengths = upTo(longest + 1).slice(first), got = planks.map(() => '')
        const draw = (at, say, length, vars = {}, tone = {}, reached = [], mine = {}) => ({
          at, say, vars, lengths: { rows: [lengths, lengths.map((l) => (l <= length ? number[l] : ''))], left: ['length', 'number'], tone },
          reached: { cells: reached }, floor: { rows: [planks, [...got]], left: ['plank', 'number'], tone: mine },
        })
        yield draw('begin', `Every length gets a number. It says how many stones the plank is worth, and it follows from the numbers of the shorter planks.${first ? ` Those below ${first} are known.` : ''}`, first - 1)
        for (const length of lengths) {
          const to = unique(cuts.filter((c) => c <= length).map((c) => length - c)).sort((a, b) => b - a), have = to.map((l) => number[l]), g = number[length]
          yield draw(g ? ['reach', 'missing', 'next'] : ['reach', 'missing'], !to.length ? `Length ${length}: no cut is possible, so no number is reached. The smallest missing one is 0.`
            : `Length ${length}: ${to.length > 1 ? 'cuts lead' : 'a cut leads'} to ${spoken(to)}, with the number${have.length > 1 ? 's' : ''} ${spoken(have)}. The smallest one missing is ${g}, so ${length} gets a ${g}.`, length, {}, { pair: to.filter((l) => l >= first).flatMap((l) => [[0, l - first], [1, l - first]]), now: [[0, length - first], [1, length - first]] }, sorted(unique(have)))
        }
        let x = 0
        for (const [i, p] of planks.entries()) {
          const before = x
          got[i] = number[p]
          x ^= got[i]
          if (planks.length < 5) yield draw('xor', `The plank of ${p} has the number ${got[i]}. ${i ? `XOR with what we had: ${before} ^ ${got[i]} = ${x}.` : `x begins with it, so x is ${x}.`}${i && got[i] && before === got[i] ? ' Equal numbers cancel.' : ''}`, longest, { x }, { now: [[0, p - first], [1, p - first]].filter(([, c]) => c >= 0) }, [], { now: [[0, i], [1, i]] })
        }
        const best = goodCut(planks, cuts, number)
        yield draw('end', x ? `x is ${x}, not 0, so return true. A winning cut: ${best.cut} off the ${planks[best.i]}. That leaves ${planks[best.i] - best.cut} with the number ${number[planks[best.i] - best.cut]}, and then all numbers cancel.`
          : 'x is 0: the numbers cancel, and each cut destroys that. The other one can always restore it. So return false.', longest, { x }, {}, [], { [x ? 'good' : 'bad']: x ? [[0, best.i], [1, best.i]] : upTo(planks.length).map((i) => [1, i]) })
        return x !== 0
      },
      code: {
        python: `
def starter_wins(planks, cuts):
    longest = max(planks)
    number = [0] * (longest + 1)                       #@ begin
    for length in range(longest + 1):
        reached = {number[length - cut] for cut in cuts if cut <= length}   #@ reach
        while number[length] in reached:               #@ missing
            number[length] += 1                        #@ next
    x = 0
    for plank in planks:
        x ^= number[plank]                             #@ xor
    return x != 0                                      #@ end
`,
        js: `
function starterWins(planks, cuts) {
  let longest = 0;
  for (const plank of planks) longest = Math.max(longest, plank);
  const number = Array(longest + 1).fill(0);           //@ begin
  for (let length = 0; length <= longest; length++) {
    const reached = new Set();
    for (const cut of cuts) {
      if (cut <= length) reached.add(number[length - cut]);   //@ reach
    }
    while (reached.has(number[length])) number[length]++;   //@ missing next
  }
  let x = 0;
  for (const plank of planks) x ^= number[plank];      //@ xor
  return x !== 0;                                      //@ end
}
`,
        java: `
class Solution {
  static boolean starterWins(int[] planks, int[] cuts) {
    int longest = 0;
    for (int plank : planks) longest = Math.max(longest, plank);
    int[] number = new int[longest + 1];               //@ begin
    for (int length = 0; length <= longest; length++) {
      boolean[] reached = new boolean[cuts.length + 1];
      for (int cut : cuts) {
        if (cut <= length) reached[number[length - cut]] = true;   //@ reach
      }
      while (reached[number[length]]) number[length]++;   //@ missing next
    }
    int x = 0;
    for (int plank : planks) x ^= number[plank];       //@ xor
    return x != 0;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool starterWins(const vector<int>& planks, const vector<int>& cuts) {
  int longest = *max_element(planks.begin(), planks.end());
  vector<int> number(longest + 1, 0);                  //@ begin
  for (int length = 0; length <= longest; length++) {
    vector<bool> reached(cuts.size() + 1, false);
    for (int cut : cuts) {
      if (cut <= length) reached[number[length - cut]] = true;   //@ reach
    }
    while (reached[number[length]]) number[length]++;  //@ missing next
  }
  int x = 0;
  for (int plank : planks) x ^= number[plank];         //@ xor
  return x != 0;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the planks that are won on their own',
      js: `
function starterWins(planks, cuts) {
  const longest = planks.reduce((a, b) => Math.max(a, b), 0), won = Array(longest + 1).fill(false);
  for (let length = 0; length <= longest; length++) won[length] = cuts.some((c) => c <= length && !won[length - c]);
  return planks.filter((p) => won[p]).length % 2 === 1;
}
`,
    },
    {
      name: 'Takes the XOR of the lengths, as if any piece were allowed',
      js: `
function starterWins(planks, cuts) {
  let x = 0;
  for (const p of planks) x ^= p;
  return x !== 0;
}
`,
    },
    {
      name: 'Takes one more than the largest number, not the smallest missing',
      js: `
function starterWins(planks, cuts) {
  const longest = planks.reduce((a, b) => Math.max(a, b), 0), number = [];
  for (let length = 0; length <= longest; length++) {
    number[length] = 0;
    for (const c of cuts) if (c <= length) number[length] = Math.max(number[length], number[length - c] + 1);
  }
  let x = 0;
  for (const p of planks) x ^= number[p];
  return x !== 0;
}
`,
    },
    {
      name: 'Divides by the largest piece plus one',
      js: `
function starterWins(planks, cuts) {
  const group = Math.max(...cuts) + 1;
  let x = 0;
  for (const p of planks) x ^= p % group;
  return x !== 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Knowing only won or lost for each plank', text: 'With the pieces 2 and 3 the planks 4 and 2 are both won on their own. Together they are won too, because the 4 can be made equal to the 2. Two planks of length 2 are won on their own as well, but together they are lost. So the mark alone does not tell what happens side by side.', wrong: 'Counts the planks that are won on their own', shows: { planks: [4, 2], cuts: [2, 3] } },
    { title: 'Using the lengths themselves', text: 'The XOR of the lengths is right if any piece may be sawn off. With a list of pieces a long plank can be worth nothing: with 2 and 3 a plank of length 5 is lost, although it is not empty.', wrong: 'Takes the XOR of the lengths, as if any piece were allowed', shows: { planks: [5], cuts: [2, 3] } },
    { title: 'Counting on from the largest number', text: 'The number is the smallest that is missing, and gaps count. From 5 the cuts 2 and 3 lead to two planks with the number 1. Nothing leads to a 0, so 5 gets the 0 and not a 2.', wrong: 'Takes one more than the largest number, not the smallest missing', shows: { planks: [5], cuts: [2, 3] } },
    { title: 'Using the remainder by k + 1', text: 'If all pieces from 1 to k are allowed, a plank is lost exactly if its length is a multiple of k + 1. As soon as the list has gaps, this rule is wrong: with 2 and 3 it calls the 4 lost, but 4 is won.', wrong: 'Divides by the largest piece plus one', shows: { planks: [4], cuts: [2, 3] } },
    { title: 'Reaching behind the beginning of the list', text: 'A piece longer than the plank cannot be sawn off. In Python `number[length - cut]` with a negative index quietly reads from the end of the list, so the check `cut <= length` must not be missing.' },
  ],
  questions: [
    { q: 'What does the number of a plank mean?', a: 'It is the size of a pile of stones that is worth just as much, when any number of stones may be taken from it. Side by side, the plank and this pile are lost for the one who has to move. A 0 means that the plank alone is lost.' },
    { q: 'How do I find the cut that wins?', a: 'Work out x, the XOR of all numbers. Look for a plank with the number g for which `g ^ x` is smaller than g, and saw it so that a plank with the number `g ^ x` is left. Such a cut always exists, because all smaller numbers can be reached from g.' },
    { q: 'What does mex mean?', a: 'It is short for minimum excluded: the smallest number from 0 up that is not in a collection. For 0, 1 and 3 it is 2, for 1 and 2 it is 0, and for an empty collection it is 0 too.' },
    { q: 'Do the numbers repeat?', a: 'Yes, from some length on. A number depends only on the ones before it, as far back as the longest piece, and there are not endlessly many ways to fill these places. For the pieces 2 and 3 the numbers 0, 0, 1, 1, 2 come again and again, so a remainder by 5 would be enough.' },
    { q: 'Can the parts be different games?', a: 'Yes. One part may be a plank, the next a pile of stones, the third a token on a network of arrows. Each part gets its number by the same rule from the places it can move to, and the XOR of all of them decides.' },
    { q: 'When does this not work?', a: 'When the two players have different moves, as in chess, or when the last move loses. When a turn may change several parts at once, the simple XOR is not right either.' },
  ],
  related: ['piles-of-stones', 'which-first-move-wins', 'take-one-to-k-stones'],
}
