const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const buttons = (n) => (n === 1 ? '1 button' : `${n} buttons`)
const xorOf = (tins) => tins.reduce((x, t) => x ^ t, 0)
// The groups 1, 2, 4, … that the tins need, largest first
const groupsOf = (tins) => { const out = [1]; while (out[0] * 2 <= Math.max(...tins)) out.unshift(out[0] * 2); return out }
const split = (x, groups) => groups.map((g) => (x & g ? g : ''))
const aloneIn = (x) => { const all = groupsOf([x]).filter((g) => x & g); return all.length > 1 ? `groups of ${spoken(all)} are` : `a group of ${all[0]} is` }
const told = ([tin, take]) => `${take} from tin ${tin}`

export default {
  rank: 596,
  title: 'Which first moves win',
  known: ['Nim'],
  also: ['winning moves in nim', 'nim sum', 'find the winning move with xor', 'nim game all winning moves'],
  level: 'medium',
  sections: ['bits'],
  tags: ['game theory', 'bit tricks'],
  topics: [],
  about: 'Buttons lie in several tins, and the last one taken wins. List every first move after which the other player cannot win any more.',

  task: [
    'Buttons lie in tins, and `tins` says how many are in each. You play against your grandmother. In a turn one takes out as many buttons as one likes, at least one, but all from the same tin. Whoever takes the very last button wins, and your grandmother never makes a mistake.',
    'It is your turn. Return **all** first moves with which you can win for certain. Write each one as `[tin, take]`: the number of the tin, counted from 0, and how many buttons you take out of it. The order of the moves does not matter. If no move wins, return an empty list.',
  ],
  call: {
    name: 'winningMoves',
    takes: { tins: { type: 'int[]', label: 'Buttons in the tins', min: 0, max: 1000000000, least: 1, upTo: 20000, most: 4 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { tins: [3, 6, 4, 2] }, out: [[0, 3], [1, 1], [3, 1]], why: 'Three moves win: empty tin 0, take 1 out of tin 1, or take 1 out of tin 3. No move in tin 2 does.' },
    { in: { tins: [5, 3, 6] }, out: [], why: 'Whatever you take, your grandmother has a good answer. So there is nothing to list.' },
    { in: { tins: [4, 9] }, out: [[1, 5]], why: 'Take 5 out of the 9. Then both tins hold 4, and you can copy every move of your grandmother in the other tin.' },
    { in: { tins: [0, 7] }, out: [[1, 7]], why: 'Only one tin holds buttons. Take them all at once, otherwise your grandmother does.' },
  ],
  limits: [
    { is: '1 to 20,000 tins', so: 'Comparing each tin with all others is 400 million steps. That is just about possible, but it can be done with a single walk.' },
    { is: '0 to 1,000,000,000 buttons in a tin', so: 'A full tin alone allows a billion moves. They cannot be tried one by one.' },
  ],
  hints: [
    'Two tins only: 4 and 9. Which move wins? Is there a second one?',
    'With three tins 6, 4 and 1 look at the 6 alone. The other two behave like a single tin. How many buttons would that one hold?',
    'If you know how many buttons the other tins are worth together, how many do you have to leave in this tin? When is that not possible?',
  ],
  asks: {
    views: { tins: { type: 'row', label: 'buttons in each tin' }, moves: { type: 'items', label: 'moves that win: [tin, take]' } },
    *steps({ tins }) {
      const draw = (say, cells = tins, tone = {}, moves = []) => ({ say, tins: { cells, tone }, moves: { cells: moves } })
      yield draw('Four tins with 3, 6, 4 and 2 buttons. It is your turn. Take from one tin as many buttons as you like.')
      yield draw('Taking out of two tins in one turn is not allowed.', [2, 5, 4, 2], { bad: [0, 1] })
      yield draw('Say you take all 4 out of tin 2. Then your grandmother can win, for example by taking 5 out of tin 1. So this move does not count.', [3, 6, 0, 2], { bad: [2] })
      yield draw('If you take 1 out of tin 1, she cannot win any more, whatever she does. Write this move down as [1, 1].', [3, 5, 4, 2], { good: [1] }, [[1, 1]])
      yield draw('Two other moves are just as good: 3 out of tin 0, and 1 out of tin 3. All three are asked for, in any order.', tins, { good: [0, 1, 3] }, [[1, 1], [0, 3], [3, 1]])
    },
  },
  cases: [
    { name: 'One button', in: { tins: [1] } },
    { name: 'Nothing to take', in: { tins: [0, 0, 0] } },
    { name: 'Two equal tins', in: { tins: [6, 6] } },
    { name: 'Every tin has a winning move', in: { tins: [4, 6, 7] } },
    { name: 'Three equal tins', in: { tins: [5, 5, 5] } },
    { name: 'Only the largest tin helps', in: { tins: [1, 2, 7, 3] } },
    { name: 'The largest tin does not help', in: { tins: [9, 8, 2, 2] } },
    { name: 'Lost, with four tins', in: { tins: [1, 2, 4, 7] } },
    { name: 'More buttons', in: { tins: [500, 321, 77, 77, 13] } },
  ],
  large: [1000, 20000],
  random(r, size) {
    const n = size ?? r.int(1, 4), tins = r.ints(n, 0, size ? 1000000000 : 7)
    if (!size && n > 1 && r.chance(0.2)) tins[n - 1] = xorOf(tins.slice(0, -1))
    return { tins }
  },
  worst: (n) => ({ tins: [...Array(n - 1).fill(999999999), 1000000000] }),
  same: 'any order',

  approaches: [
    {
      id: 'try-every-move',
      name: 'Try every move and test what is left',
      time: 'O(n · s)', space: 'O(1)',
      cost: 's is the number of all buttons, and there are just as many moves. After each move all n tins are read once. For 3, 6, 4, 2 that is 15 moves with 4 tins each.',
      idea: [
        'A move wins if it leaves a position that is lost for the one who has to move. So make each move, and test what is left.',
        'The test: think of each number as made of groups of 1, 2, 4, 8 and so on, each size at most once, so 6 is 4 + 2. If every size appears in an **even** number of tins, the groups form pairs, and the position is lost for the one to move: every move breaks a pair, and the answer to it mends all pairs again. At the end the tins are empty, and that is lost as well.',
        'The operation XOR, written `^`, does this test for all sizes at once: two equal groups cancel. What is left over in the end is 0 exactly if everything is in pairs.',
      ],
      right: 'Every allowed move is tried, so none can be forgotten. A move is written down only if the rest is lost for your grandmother, and that is what winning means. No other move can win, because from a position with a group that is alone she can always make pairs again.',
      use: 'For small tins, and to check a faster solution. With 20,000 full tins it would run for years.',
      growth: false,
      views: { tins: { type: 'row', label: 'tins after the move' }, moves: { type: 'items', label: 'moves that win: [tin, take]' } },
      *steps({ tins }) {
        const moves = []
        const draw = (at, say, cells = tins, tone = {}, vars = {}) => ({ at, say, vars, tins: { cells, tone }, moves: { cells: moves } })
        yield draw('begin', `Make each move and look at what is left for your grandmother. x is the XOR of all tins. If it is 0, all groups are in pairs and she has lost.`)
        for (const [i, tin] of tins.entries()) for (let take = 1; take <= tin; take++) {
          const cells = tins.map((t, j) => (j === i ? t - take : t)), x = xorOf(cells)
          if (!x) moves.push([i, take])
          yield draw(x ? 'test' : ['test', 'found'], x
            ? `Take ${take} from tin ${i}. ${tins.length > 1 ? `${spoken(cells)} are left` : `${cells[0]} ${cells[0] === 1 ? 'is' : 'are'} left`}, and x is ${x}: ${aloneIn(x)} without a partner, so she can win.`
            : `Take ${take} from tin ${i}. ${tins.length > 1 ? `${spoken(cells)} are left` : 'Nothing is left'}, and x is 0. Now she has lost, so this move goes on the list.`, cells, { [x ? 'bad' : 'good']: [i] }, { x })
        }
        yield draw('end', moves.length ? `All moves are tried. ${moves.length === 1 ? `One of them wins: ${told(moves[0])}.` : `${moves.length} of them win: ${spoken(moves.map(told))}.`}` : 'All moves are tried, and none of them wins. Return an empty list.', tins, { good: moves.map(([i]) => i) })
        return moves
      },
      code: {
        python: `
def winning_moves(tins):
    moves = []                                         #@ begin
    for i, tin in enumerate(tins):
        for take in range(1, tin + 1):
            x = tin - take                             #@ test
            for j, other in enumerate(tins):
                if j != i:
                    x ^= other                         #@ test
            if x == 0:
                moves.append([i, take])                #@ found
    return moves                                       #@ end
`,
        js: `
function winningMoves(tins) {
  const moves = [];                                    //@ begin
  for (let i = 0; i < tins.length; i++) {
    for (let take = 1; take <= tins[i]; take++) {
      let x = tins[i] - take;                          //@ test
      for (let j = 0; j < tins.length; j++) {
        if (j !== i) x ^= tins[j];                     //@ test
      }
      if (x === 0) moves.push([i, take]);              //@ found
    }
  }
  return moves;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] winningMoves(int[] tins) {
    List<int[]> moves = new ArrayList<>();             //@ begin
    for (int i = 0; i < tins.length; i++) {
      for (int take = 1; take <= tins[i]; take++) {
        int x = tins[i] - take;                        //@ test
        for (int j = 0; j < tins.length; j++) {
          if (j != i) x ^= tins[j];                    //@ test
        }
        if (x == 0) moves.add(new int[] {i, take});    //@ found
      }
    }
    return moves.toArray(new int[0][]);                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> winningMoves(const vector<int>& tins) {
  int n = tins.size();
  vector<vector<int>> moves;                           //@ begin
  for (int i = 0; i < n; i++) {
    for (int take = 1; take <= tins[i]; take++) {
      int x = tins[i] - take;                          //@ test
      for (int j = 0; j < n; j++) {
        if (j != i) x ^= tins[j];                      //@ test
      }
      if (x == 0) moves.push_back({i, take});          //@ found
    }
  }
  return moves;                                        //@ end
}
`,
      },
    },
    {
      id: 'what-the-others-are-worth',
      name: 'Make this tin equal to all the others',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n tins the other n − 1 are read once. How many buttons lie in them does not matter any more.',
      idea: [
        'With two tins it is easy: make them equal, then copy every move. With more tins it is the same, once you see **the others as a single tin**.',
        'What are the others worth? XOR them. Groups that appear twice cancel, and what stays is one number, `others`. Tins with 3, 4 and 2 buttons for example are worth one tin with 5.',
        'So this tin has to hold exactly `others` buttons after your move. If it holds more, take the difference. If it holds as many or fewer, no move in this tin wins, because you cannot put buttons in.',
      ],
      right: 'After your move everything has to be in pairs, so this tin needs exactly the groups that are alone among the others. That is one number and no second one, so each tin has at most one winning move, and the only question is whether you can get down to this number by taking buttons away.',
      use: 'To find the moves with pencil and paper, tin by tin. In a program the next step saves the walk through the others.',
      views: { groups: { type: 'grid', label: 'groups in each tin, last line: the others' }, moves: { type: 'items', label: 'moves that win: [tin, take]' } },
      *steps({ tins }) {
        const moves = [], groups = groupsOf(tins), all = upTo(groups.length), n = tins.length
        const draw = (at, say, i, here, others, vars = {}, tone = {}) => {
          const now = tins.map((t, j) => (j === i ? here : t))
          return { at, say, vars, groups: { rows: [...now.map((t) => split(t, groups)), split(others ?? 0, groups)], top: groups, left: [...now.map((t, j) => `tin ${j}: ${t}`), 'others'], tone }, moves: { cells: moves } }
        }
        const filled = (row, x) => all.filter((c) => x & groups[c]).map((c) => [row, c])
        // Among the others two equal groups cancel. With an odd number the last one stays.
        const cancelled = (i) => all.flatMap((c) => { const rows = upTo(n).filter((j) => j !== i && tins[j] & groups[c]); return rows.slice(0, rows.length - (rows.length % 2)).map((j) => [j, c]) })
        const staying = (i, others) => filled(n, others).flatMap(([, c]) => [[upTo(n).filter((j) => j !== i && tins[j] & groups[c]).at(-1), c], [n, c]])
        yield draw('begin', 'Look at one tin after the other. All the others together behave like a single tin. How many buttons would that one hold?', null)
        for (const [i, tin] of tins.entries()) {
          const rest = tins.filter((_, j) => j !== i), others = xorOf(rest)
          yield draw('others', `Tin ${i} holds ${tin}. ${!rest.length ? 'There are no others, so they are worth 0.' : rest.length === 1 ? `The other one holds ${others}.` : `Among the others, ${spoken(rest)}, equal groups cancel. ${others ? `What stays is ${others}, so they are worth one tin of ${others}.` : 'Nothing stays, so they are worth nothing.'}`}`, i, tin, others, { others }, { now: filled(i, tin), gone: cancelled(i), pair: staying(i, others) })
          if (tin > others) {
            moves.push([i, tin - others])
            yield draw(['compare', 'found'], `${tin} is more than ${others}. Take ${tin - others}, so that tin ${i} holds ${others ? `${others} as well` : 'nothing'}. ${others ? 'Now both sides are equal' : 'Now every group has a partner'}, and she has lost.`, i, others, others, { others }, { good: [...filled(i, others), ...filled(n, others)], gone: cancelled(i) })
          } else yield draw('compare', tin === others ? `${tin} and ${others} are equal already. Every move here would break that, so none wins.` : `Tin ${i} would need ${others} buttons, but it holds only ${tin}. You cannot put any in, so no move here wins.`, i, tin, others, { others }, { bad: [...filled(i, tin), ...filled(n, others)], gone: cancelled(i) })
        }
        yield draw('end', moves.length ? `Every tin was looked at once. ${moves.length === 1 ? 'One move wins' : `${moves.length} moves win`}: ${spoken(moves.map(told))}.` : 'No tin has a winning move, so return an empty list.', null)
        return moves
      },
      code: {
        python: `
def winning_moves(tins):
    moves = []                                         #@ begin
    for i, tin in enumerate(tins):
        others = 0
        for j, other in enumerate(tins):
            if j != i:
                others ^= other                        #@ others
        if tin > others:                               #@ compare
            moves.append([i, tin - others])            #@ found
    return moves                                       #@ end
`,
        js: `
function winningMoves(tins) {
  const moves = [];                                    //@ begin
  for (let i = 0; i < tins.length; i++) {
    let others = 0;
    for (let j = 0; j < tins.length; j++) {
      if (j !== i) others ^= tins[j];                  //@ others
    }
    if (tins[i] > others) {                            //@ compare
      moves.push([i, tins[i] - others]);               //@ found
    }
  }
  return moves;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] winningMoves(int[] tins) {
    List<int[]> moves = new ArrayList<>();             //@ begin
    for (int i = 0; i < tins.length; i++) {
      int others = 0;
      for (int j = 0; j < tins.length; j++) {
        if (j != i) others ^= tins[j];                 //@ others
      }
      if (tins[i] > others) {                          //@ compare
        moves.add(new int[] {i, tins[i] - others});    //@ found
      }
    }
    return moves.toArray(new int[0][]);                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> winningMoves(const vector<int>& tins) {
  int n = tins.size();
  vector<vector<int>> moves;                           //@ begin
  for (int i = 0; i < n; i++) {
    int others = 0;
    for (int j = 0; j < n; j++) {
      if (j != i) others ^= tins[j];                   //@ others
    }
    if (tins[i] > others) {                            //@ compare
      moves.push_back({i, tins[i] - others});          //@ found
    }
  }
  return moves;                                        //@ end
}
`,
      },
    },
    {
      id: 'take-it-out-of-the-total',
      name: 'Take each tin out of the XOR of all',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk for the XOR of all tins, a second one that asks each tin one question. The list of moves is the answer and does not count as extra room.',
      idea: [
        'The value of the others does not have to be worked out anew for every tin. XOR can be undone: `x ^ x` is 0, so what was put in once goes out again when it is put in a second time.',
        'So make the XOR of **all** tins once and call it `x`. Then `x ^ tin` is the XOR of the others. If the tin holds more than that, leave `x ^ tin` in it and take the rest.',
        'In the picture that means: where x has a group, the row of the tin changes. Groups that are there go out, missing ones come in. The tin gets smaller only if the **largest** group of x goes out.',
      ],
      right: 'The tin itself is in `x` once. Putting it in again cancels it, and the order plays no part in XOR. So `x ^ tin` is the same number that the walk through the others gives, and the comparison is the same too.',
      use: 'Always. With x = 0 it lists nothing, since then `x ^ tin` equals the tin itself, so there is no need for a special case.',
      views: { groups: { type: 'grid', label: 'groups in each tin, last line: x' }, moves: { type: 'items', label: 'moves that win: [tin, take]' } },
      *steps({ tins }) {
        const groups = groupsOf(tins), n = tins.length, moves = [], x = xorOf(tins), leave = Array(n).fill(''), take = Array(n).fill(''), all = upTo(groups.length)
        const draw = (at, say, vars, tone = {}, sum = x) => ({
          at, say, vars, groups: { rows: [...tins.map((t, i) => [...split(t, groups), leave[i], take[i]]), [...split(sum, groups), '', '']], top: [...groups, 'leave', 'take'], left: [...tins.map((t, i) => `tin ${i}: ${t}`), 'x'], tone },
          moves: { cells: moves },
        })
        const cells = (row, value) => all.filter((c) => value & groups[c]).map((c) => [row, c])
        yield draw('all', `Which groups are without a partner? x is the XOR of all tins: ${tins.length < 5 ? `${tins.join(' ^ ')} = ${x}` : x}. ${x ? 'These groups are alone.' : 'So everything is in pairs.'}`, { x }, { now: cells(n, x) })
        if (x) yield draw('all', `The largest group of x is ${groups.find((g) => x & g)}. A tin can only get smaller if this group goes out of it, so the winning moves are in tins that have it.`, { x }, { now: [[n, all.find((c) => x & groups[c])]], pair: tins.flatMap((t, i) => (t & groups.find((g) => x & g) ? [[i, all.find((c) => x & groups[c])]] : [])) })
        for (const [i, tin] of tins.entries()) {
          const others = x ^ tin
          leave[i] = others
          if (tin > others) {
            take[i] = tin - others
            moves.push([i, tin - others])
            yield draw(['others', 'compare', 'found'], `Tin ${i}: take it out of the total, ${x} ^ ${tin} = ${others}, and that is what the others are worth. So leave ${others} and take ${buttons(tin - others)}.`, { x, others }, { now: cells(i, tin), pair: cells(n, x), good: [[i, groups.length], [i, groups.length + 1]] })
          } else yield draw(['others', 'compare'], `Tin ${i}: ${x} ^ ${tin} = ${others}. The others are worth ${others}, and that is ${others === tin ? 'what the tin holds already' : `more than the ${tin} in it`}. So no move here wins.`, { x, others }, { now: cells(i, tin), pair: cells(n, x), bad: [[i, groups.length]] })
        }
        yield draw('end', moves.length ? `${moves.length === 1 ? 'One tin has' : `${moves.length} tins have`} the largest group of x, and each gives one move. That number is always odd, otherwise the group would not be alone.` : 'x is 0, so nothing can be won. Return an empty list.', { x }, { good: moves.flatMap(([i]) => [[i, groups.length], [i, groups.length + 1]]) })
        return moves
      },
      code: {
        python: `
def winning_moves(tins):
    x = 0
    for tin in tins:
        x ^= tin                                       #@ all
    moves = []
    for i, tin in enumerate(tins):
        others = x ^ tin                               #@ others
        if tin > others:                               #@ compare
            moves.append([i, tin - others])            #@ found
    return moves                                       #@ end
`,
        js: `
function winningMoves(tins) {
  let x = 0;
  for (const tin of tins) x ^= tin;                    //@ all
  const moves = [];
  for (let i = 0; i < tins.length; i++) {
    const others = x ^ tins[i];                        //@ others
    if (tins[i] > others) moves.push([i, tins[i] - others]);   //@ found compare
  }
  return moves;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] winningMoves(int[] tins) {
    int x = 0;
    for (int tin : tins) x ^= tin;                     //@ all
    List<int[]> moves = new ArrayList<>();
    for (int i = 0; i < tins.length; i++) {
      int others = x ^ tins[i];                        //@ others
      if (tins[i] > others) moves.add(new int[] {i, tins[i] - others});   //@ found compare
    }
    return moves.toArray(new int[0][]);                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> winningMoves(const vector<int>& tins) {
  int x = 0;
  for (int tin : tins) x ^= tin;                       //@ all
  vector<vector<int>> moves;
  for (int i = 0; i < (int)tins.size(); i++) {
    int others = x ^ tins[i];                          //@ others
    if (tins[i] > others) moves.push_back({i, tins[i] - others});   //@ found compare
  }
  return moves;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes x buttons out of every tin that has so many',
      js: `
function winningMoves(tins) {
  let x = 0;
  for (const t of tins) x ^= t;
  const moves = [];
  tins.forEach((t, i) => { if (x > 0 && t >= x) moves.push([i, x]); });
  return moves;
}
`,
    },
    {
      name: 'Stops at the first tin with a winning move',
      js: `
function winningMoves(tins) {
  let x = 0;
  for (const t of tins) x ^= t;
  for (let i = 0; i < tins.length; i++) if ((x ^ tins[i]) < tins[i]) return [[i, tins[i] - (x ^ tins[i])]];
  return [];
}
`,
    },
    {
      name: 'Lists how many buttons stay, not how many are taken',
      js: `
function winningMoves(tins) {
  let x = 0;
  for (const t of tins) x ^= t;
  const moves = [];
  tins.forEach((t, i) => { if ((x ^ t) < t) moves.push([i, x ^ t]); });
  return moves;
}
`,
    },
    {
      name: 'Always makes the largest tin equal to the second largest',
      js: `
function winningMoves(tins) {
  const order = tins.map((t, i) => [t, i]).sort((a, b) => b[0] - a[0]);
  const second = order.length > 1 ? order[1][0] : 0;
  return order[0][0] > second ? [[order[0][1], order[0][0] - second]] : [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking x buttons away', text: 'x is not the number to take. It names the groups that change. In the tin with 6 and x = 3 the 2 goes out and a 1 comes in, so 5 stay and only 1 button is taken.', wrong: 'Takes x buttons out of every tin that has so many', shows: { tins: [3, 6, 4, 2] } },
    { title: 'Being content with one move', text: 'If there is a winning move, there may be more: 1, 3, 5 and so on, always an odd number. The largest group of x lies in an odd number of tins, and each of them has one.', wrong: 'Stops at the first tin with a winning move', shows: { tins: [2, 3, 2] } },
    { title: 'Mixing up what stays and what goes', text: '`x ^ tin` is the number of buttons that stay in the tin. Asked is how many you take out, so subtract it from what is there.', wrong: 'Lists how many buttons stay, not how many are taken', shows: { tins: [4, 9] } },
    { title: 'Making two tins equal although there are more', text: 'That wins only when nothing else is left, or when the other tins cancel each other. With 6, 4 and 1 the 6 has to go down to 5, because 4 and 1 together are worth 5.', wrong: 'Always makes the largest tin equal to the second largest', shows: { tins: [6, 4, 1] } },
    { title: 'Forgetting that you cannot put buttons in', text: 'For every tin there is a number that would make things even, also for the 4 in the first sample: it would need 7. Only the check whether the tin holds more than that sorts out the moves that are possible.' },
  ],
  questions: [
    { q: 'Why can a tin have only one winning move?', a: 'After the move the tin has to hold exactly what the others are worth, and that is one number. With any other amount something is left without a partner, and the other player can use it.' },
    { q: 'Why is the number of winning moves odd or zero?', a: 'Look at the largest group in x. It is alone, so it lies in an odd number of tins. In each of these the group goes out, the tin gets smaller whatever happens to the smaller groups, and that is a legal move. In all other tins it would have to come in, and they would get larger.' },
    { q: 'How do I play on after the first move?', a: 'The same way. After every move of the other player x is no longer 0, so there is at least one winning move again. Work it out from the new numbers and take it, until the tins are empty.' },
    { q: 'What should I do if no move wins?', a: 'Then the other player wins if they make no mistake. Take only one button from a full tin: the game gets longer, and there are more chances for a mistake.' },
    { q: 'What changes if the last button loses?', a: 'Hardly anything. The same moves are right as long as at least two tins hold more than one button after your move. Only when all other tins hold 0 or 1, take so many that an odd number of single buttons is left.' },
  ],
  related: ['piles-of-stones', 'piles-with-allowed-moves', 'number-without-a-partner'],
}
