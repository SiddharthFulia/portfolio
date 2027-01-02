const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const different = (r, k, least, most) => { const all = new Set(); while (all.size < k) all.add(r.int(least, most)); return [...all] }
const draw = (at, say, vars, marks, tone = {}, moves = [], used = []) => ({
  at, say, vars,
  piles: { cells: marks.map((m) => (m === undefined ? '' : m ? 'w' : 'L')), tone },
  moves: { cells: moves, tone: { now: used } },
})
const VIEWS = { moves: { type: 'set', label: 'numbers you may take' }, piles: { type: 'row', label: 'chestnuts in the pile: L is lost, w is won' } }
const colours = (marks, leave = []) => ({ good: upTo(marks.length).filter((i) => marks[i] === true && !leave.includes(i)), bad: upTo(marks.length).filter((i) => marks[i] === false && !leave.includes(i)) })

export default {
  rank: 23004,
  title: 'Won or lost, for any allowed moves',
  known: ['Subtraction game'],
  also: ['winning and losing positions', 'subtraction set', 'stones with a list of allowed moves', 'take away game dp'],
  level: 'easy',
  sections: ['dp-sequences'],
  parts: { games: 'positions', 'dp-sequences': 'first-tables' },
  tags: ['game theory', 'dynamic programming'],
  topics: [],
  about: 'Only certain numbers of chestnuts may be taken from a pile, and whoever cannot move loses. From which piles is the game lost?',

  task: [
    'Two players take turns at a pile of chestnuts. In a turn you take exactly as many as one of the numbers in `moves` says, and never more than there are. Whoever has to move and cannot do so loses. That happens at the empty pile, but also at 1 chestnut if the smallest number is 2.',
    'A pile is lost if the one who has to move there loses against a player who makes no mistake. Return all lost piles from 0 to `n` chestnuts, the smallest first. The numbers in `moves` are all different and stand in any order.',
  ],
  call: {
    name: 'lostPiles',
    takes: {
      n: { type: 'int', label: 'Largest pile', min: 0, max: 100000, most: 14 },
      moves: { type: 'int[]', label: 'Numbers you may take', min: 1, max: 100000, least: 1, upTo: 20, most: 5 },
    },
    gives: 'int[]',
    valid: ({ moves }) => (new Set(moves).size === moves.length ? undefined : 'Every number may stand in moves only once.'),
  },
  examples: [
    { in: { n: 9, moves: [2, 5] }, out: [0, 1, 4, 7, 8], why: 'With 0 or 1 chestnut nobody can move. From 4 the only move leads to 2, and there the other one takes the last two. From 9 you take 2 and leave 7, so 9 is not lost.' },
    { in: { n: 8, moves: [3, 1, 2] }, out: [0, 4, 8], why: 'With 4 chestnuts you leave 1, 2 or 3, and the other one takes them all. The same happens to you again at 8.' },
    { in: { n: 2, moves: [7, 4] }, out: [0, 1, 2], why: 'None of these piles has enough chestnuts for a move.' },
  ],
  limits: [
    { is: 'Piles up to 100,000', so: 'A function that calls itself for the next smaller pile would be 100,000 calls deep. Go upwards with a loop.' },
    { is: '1 to 20 numbers in `moves`, each from 1 to 100,000', so: 'For each pile there are at most 20 moves, which makes 2 million looks in all.' },
  ],
  hints: [
    'Begin at the end of the game: which piles are lost because nobody can move there at all?',
    'You win from a pile if at least one move leaves a lost pile to the other one. When is a pile lost, then?',
    'Go from 0 upwards and write a mark for each pile. All piles that a move leads to are smaller, so they have their mark already.',
  ],
  asks: {
    views: VIEWS,
    *steps({ n, moves }) {
      const show = (say, tone = {}, used, known = {}) => draw([], say, {}, upTo(n + 1).map((i) => known[i]), tone, moves, used)
      const look = ({ say, piles, moves: m }) => ({ say, piles, moves: m })
      yield look(show('Here you may take 2 chestnuts or 5, nothing else. We ask about the piles from 0 to 9.'))
      yield look(show('From a pile of 7 you can leave 5 or 2.', { now: [7], pair: [5, 2] }, [2, 5]))
      yield look(show('From 3 only one move is possible, to 1. You cannot take 5 out of 3.', { now: [3], pair: [1] }, [2]))
      yield look(show('At 1 nobody can move, although a chestnut is left. Whoever has to move there has lost.', { bad: [1] }, [], { 1: false }))
      yield look(show('So 3 is a good pile to have: you leave 1, and the other one is stuck.', { good: [3], bad: [1] }, [2], { 1: false, 3: true }))
      yield look(show('Return all piles that are bad for the one to move: 0, 1, 4, 7 and 8.', { bad: [0, 1, 4, 7, 8] }, [], { 0: false, 1: false, 4: false, 7: false, 8: false }))
    },
  },
  hidden: [
    { name: 'Only the empty pile', in: { n: 0, moves: [1] }, breaks: 'Leaving the empty pile out of the answer, or reading the mark of pile 1, which does not exist here.' },
    { name: 'No number fits', in: { n: 4, moves: [6, 9] }, breaks: 'Looking at a pile below 0 and taking it for a lost one. Nobody can leave fewer than 0 chestnuts.', catches: ['Takes more than there is'] },
    { name: 'One chestnut stays behind', in: { n: 5, moves: [3] }, breaks: 'Believing that only the empty pile ends the game. At 1 and 2 nobody can move either.', catches: ['Knows only the empty pile as an end'] },
    { name: 'One good move and one bad', in: { n: 7, moves: [1, 6] }, breaks: 'Asking for all moves to be good. One move to a lost pile is enough to win.', catches: ['Wants every move to be good'] },
    { name: 'The large move is a trap', in: { n: 6, moves: [1, 3, 4] }, breaks: 'Always taking as many as possible. From 5 that leaves 1, a won pile. Taking 3 leaves 2 and wins.', catches: ['Always takes the largest number that fits'] },
    { name: 'A list with a gap', in: { n: 10, moves: [1, 2, 4] }, breaks: 'Using the rule for all numbers from 1 to k. Here 3 is missing, and the pattern is another one.', catches: ['Uses the rule for all numbers up to the largest'] },
    { name: 'The large number comes first', in: { n: 6, moves: [5, 2] }, breaks: 'Leaving the loop at the first number that is too large. The smaller one behind it would still fit.', catches: ['Stops at the first number that is too large'] },
    { name: 'Largest pile, one at a time', size: 100000, make: (r, n) => ({ n, moves: [1] }), want: ({ n }) => upTo((n >> 1) + 1).map((i) => 2 * i), breaks: 'Calling the function again for each smaller pile. 100,000 open calls are more than most languages allow.' },
    { name: 'Largest pile, twenty numbers', size: 100000, make: (r, n) => ({ n, moves: r.shuffle(upTo(20).map((i) => i + 1)) }), want: ({ n }) => upTo(Math.floor(n / 21) + 1).map((i) => 21 * i), breaks: 'Playing every game to its end. With twenty moves at each turn their number has tens of thousands of digits.', catches: ['Stops at the first number that is too large'] },
    { name: 'Largest pile, numbers by chance', size: 100000, make: (r, n) => ({ n, moves: different(r, Math.min(20, n), 1, Math.min(300, n)) }), breaks: 'Trusting that a pattern from the first few piles goes on. With such numbers it takes long to settle.', catches: ['Uses the rule for all numbers up to the largest', 'Always takes the largest number that fits'] },
    { name: 'Nothing but the whole pile', size: 100000, make: (r, n) => ({ n, moves: [n] }), want: ({ n }) => upTo(n), breaks: 'Taking more than there is, this time 99,999 times in a row. Only the largest pile is won.', catches: ['Takes more than there is', 'Knows only the empty pile as an end'] },
  ],
  random: (r, n) => (n ? { n, moves: different(r, Math.min(20, n), 1, Math.min(n, 400)) } : { n: r.int(0, 14), moves: different(r, r.int(1, 4), 1, 8) }),
  worst: (n) => ({ n, moves: [1, 2, 3, 4, 5, 6, 7, 8] }),

  approaches: [
    {
      id: 'look-back',
      name: 'Look back from each pile',
      time: 'O(n · k)', space: 'O(n)', growth: false,
      cost: 'For each of the n + 1 piles at most k moves are tried, and the search stops at the first good one. That is 2 million looks at most.',
      idea: [
        'Give every pile a mark, won or lost for the one who has to move, and begin at 0. The empty pile is lost.',
        'For the next pile look at each allowed move. If one of them leaves a pile that is marked as lost, take it: this pile is won. If there is no such move, or no move at all, it is lost.',
        'All piles behind a move are smaller, so their marks are there already. Collect the lost piles on the way.',
      ],
      right: 'You win if you can hand a lost pile to the other one, by what lost means. If every move hands over a won pile, the other one wins after each of them. Without any move you have lost by the rules. One of these three cases always holds, and each mark rests only on marks that were made before it.',
      use: 'For any game in which a move always leads to something smaller. Only the list of moves has to be another one.',
      views: VIEWS,
      *steps({ n, moves }) {
        const marks = Array(n + 1).fill(undefined), lost = []
        yield draw('begin', `Go from 0 up to ${n}. Each pile gets a mark for the one who has to move there.`, {}, marks, {}, moves)
        for (let pile = 0; pile <= n; pile++) {
          const fits = moves.filter((m) => m <= pile), good = fits.find((m) => marks[pile - m] === false), to = [...new Set(fits.map((m) => pile - m))]
          marks[pile] = good !== undefined
          if (!marks[pile]) lost.push(pile)
          const say = good !== undefined ? `Pile ${pile}: take ${good} and leave ${pile - good}. That is lost for the other one, so ${pile} is won.`
            : fits.length ? `Pile ${pile}: you can only leave ${spoken(to, 'or')}. ${to.length > 2 ? 'All of them are' : to.length > 1 ? 'Both are' : 'That is'} won for the other one, so ${pile} is lost.`
              : pile ? `Pile ${pile}: no number fits. Whoever has to move is stuck, so ${pile} is lost too.` : 'Pile 0: nothing is left, and whoever has to move is stuck. Lost.'
          yield draw(good !== undefined ? ['look', 'won'] : ['look', 'lost'], say, { pile }, marks, { ...colours(marks, [pile, ...(good !== undefined ? [pile - good] : to)]), now: [pile], pair: good !== undefined ? [pile - good] : to }, moves, good !== undefined ? [good] : fits)
        }
        yield draw('end', `Every pile has its mark. Return the lost ones: ${lost.length > 8 ? `${lost.slice(0, 8).join(', ')} and so on` : spoken(lost)}.`, {}, marks, { bad: lost }, moves)
        return lost
      },
      code: {
        python: `
def lost_piles(n, moves):
    won = [False] * (n + 1)                          #@ begin
    lost = []                                        #@ begin
    for pile in range(n + 1):
        for take in moves:                           #@ look
            if take <= pile and not won[pile - take]:
                won[pile] = True                     #@ won
                break
        if not won[pile]:
            lost.append(pile)                        #@ lost
    return lost                                      #@ end
`,
        js: `
function lostPiles(n, moves) {
  const won = Array(n + 1).fill(false);              //@ begin
  const lost = [];                                   //@ begin
  for (let pile = 0; pile <= n; pile++) {
    for (const take of moves) {                      //@ look
      if (take <= pile && !won[pile - take]) {
        won[pile] = true;                            //@ won
        break;
      }
    }
    if (!won[pile]) lost.push(pile);                 //@ lost
  }
  return lost;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lostPiles(int n, int[] moves) {
    boolean[] won = new boolean[n + 1];              //@ begin
    List<Integer> lost = new ArrayList<>();          //@ begin
    for (int pile = 0; pile <= n; pile++) {
      for (int take : moves) {                       //@ look
        if (take <= pile && !won[pile - take]) {
          won[pile] = true;                          //@ won
          break;
        }
      }
      if (!won[pile]) lost.add(pile);                //@ lost
    }
    return lost.stream().mapToInt(x -> x).toArray(); //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lostPiles(int n, const vector<int>& moves) {
  vector<bool> won(n + 1, false);                    //@ begin
  vector<int> lost;                                  //@ begin
  for (int pile = 0; pile <= n; pile++) {
    for (int take : moves) {                         //@ look
      if (take <= pile && !won[pile - take]) {
        won[pile] = true;                            //@ won
        break;
      }
    }
    if (!won[pile]) lost.push_back(pile);            //@ lost
  }
  return lost;                                       //@ end
}
`,
      },
    },
    {
      id: 'push-from-the-lost',
      name: 'Let only the lost piles speak',
      time: 'O(n + l · k)', space: 'O(n)', growth: false,
      cost: 'Only the l lost piles go through the k moves. With the numbers 1 to 20 every 21st pile is lost, so that is a twentieth of the work.',
      idea: [
        'Turn the question round. A lost pile makes others won: all those from which one move leads to it. From pile p these are p + m for each allowed number m.',
        'Go upwards from 0. When you come to a pile without a mark, no smaller lost pile has reached it, so it is lost itself. Write it down, and mark every pile it makes won.',
        'When you come to a pile with a mark, go on. It is won, and it says nothing about others.',
      ],
      right: 'A pile is won exactly if some move leads to a lost one. When the walk comes to pile p, every smaller lost pile has marked all piles one move above it. So p has a mark if such a move exists, and none if it does not. Nothing that comes later can change that, as larger piles only mark even larger ones.',
      use: 'When there are many moves and few lost piles. With a network of positions instead of a pile the same idea starts at the positions without a move.',
      views: VIEWS,
      *steps({ n, moves }) {
        const marks = Array(n + 1).fill(undefined), lost = []
        yield draw('begin', `No pile up to ${n} has a mark yet. Go upwards from 0.`, {}, marks, {}, moves)
        for (let pile = 0; pile <= n; pile++) {
          if (marks[pile]) continue
          const skipped = pile ? upTo(pile).filter((i) => i > lost.at(-1)) : []
          marks[pile] = false
          lost.push(pile)
          const old = upTo(n + 1).filter((i) => marks[i]), reach = moves.map((m) => pile + m).filter((x) => x <= n).sort((a, b) => a - b), fresh = reach.filter((x) => !marks[x])
          for (const x of reach) marks[x] = true
          yield draw(reach.length ? ['lost', 'mark'] : 'lost', `${skipped.length ? `${spoken(skipped)} ${skipped.length > 1 ? 'are' : 'is'} won, go on. ` : ''}${pile} has no mark, so it is lost. ${reach.length ? (fresh.length ? `One move leads here from ${spoken(reach)}, so ${reach.length > 1 ? 'these are' : 'that is'} won.` : `One move leads here from ${spoken(reach)}, which ${reach.length > 1 ? 'are' : 'is'} marked as won already.`) : `Any pile that leads here is larger than ${n}.`}`.replace(/^(.{166}).+$/, '$1 …'), { pile }, marks, { bad: lost.slice(0, -1), now: [pile], pair: reach, good: old.filter((x) => !reach.includes(x)) }, moves, moves.filter((m) => pile + m <= n))
        }
        yield draw('end', `The walk is at its end. Return the lost ones: ${lost.length > 8 ? `${lost.slice(0, 8).join(', ')} and so on` : spoken(lost)}.`, {}, marks, colours(marks), moves)
        return lost
      },
      code: {
        python: `
def lost_piles(n, moves):
    won = [False] * (n + 1)                          #@ begin
    lost = []                                        #@ begin
    for pile in range(n + 1):
        if won[pile]:
            continue
        lost.append(pile)                            #@ lost
        for take in moves:
            if pile + take <= n:
                won[pile + take] = True              #@ mark
    return lost                                      #@ end
`,
        js: `
function lostPiles(n, moves) {
  const won = Array(n + 1).fill(false);              //@ begin
  const lost = [];                                   //@ begin
  for (let pile = 0; pile <= n; pile++) {
    if (won[pile]) continue;
    lost.push(pile);                                 //@ lost
    for (const take of moves) {
      if (pile + take <= n) won[pile + take] = true; //@ mark
    }
  }
  return lost;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lostPiles(int n, int[] moves) {
    boolean[] won = new boolean[n + 1];              //@ begin
    List<Integer> lost = new ArrayList<>();          //@ begin
    for (int pile = 0; pile <= n; pile++) {
      if (won[pile]) continue;
      lost.add(pile);                                //@ lost
      for (int take : moves) {
        if (pile + take <= n) won[pile + take] = true;   //@ mark
      }
    }
    return lost.stream().mapToInt(x -> x).toArray(); //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lostPiles(int n, const vector<int>& moves) {
  vector<bool> won(n + 1, false);                    //@ begin
  vector<int> lost;                                  //@ begin
  for (int pile = 0; pile <= n; pile++) {
    if (won[pile]) continue;
    lost.push_back(pile);                            //@ lost
    for (int take : moves) {
      if (pile + take <= n) won[pile + take] = true; //@ mark
    }
  }
  return lost;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Uses the rule for all numbers up to the largest',
      js: `
function lostPiles(n, moves) {
  const round = Math.max(...moves) + 1, lost = [];
  for (let pile = 0; pile <= n; pile += round) lost.push(pile);
  return lost;
}
`,
    },
    {
      name: 'Takes more than there is',
      js: `
function lostPiles(n, moves) {
  const won = Array(n + 1).fill(false), lost = [];
  for (let pile = 0; pile <= n; pile++) {
    if (pile > 0) won[pile] = moves.some((take) => !won[pile - take]);
    if (!won[pile]) lost.push(pile);
  }
  return lost;
}
`,
    },
    {
      name: 'Wants every move to be good',
      js: `
function lostPiles(n, moves) {
  const won = Array(n + 1).fill(false), lost = [];
  for (let pile = 0; pile <= n; pile++) {
    const fits = moves.filter((take) => take <= pile);
    won[pile] = fits.length > 0 && fits.every((take) => !won[pile - take]);
    if (!won[pile]) lost.push(pile);
  }
  return lost;
}
`,
    },
    {
      name: 'Always takes the largest number that fits',
      js: `
function lostPiles(n, moves) {
  const won = Array(n + 1).fill(false), lost = [];
  for (let pile = 0; pile <= n; pile++) {
    let take = 0;
    for (const m of moves) if (m <= pile && m > take) take = m;
    won[pile] = take > 0 && !won[pile - take];
    if (!won[pile]) lost.push(pile);
  }
  return lost;
}
`,
    },
    {
      name: 'Knows only the empty pile as an end',
      js: `
function lostPiles(n, moves) {
  const won = Array(n + 1).fill(false), lost = [0];
  for (let pile = 1; pile <= n; pile++) {
    const fits = moves.filter((take) => take <= pile);
    won[pile] = fits.length === 0 || fits.some((take) => !won[pile - take]);
    if (!won[pile]) lost.push(pile);
  }
  return lost;
}
`,
    },
    {
      name: 'Stops at the first number that is too large',
      js: `
function lostPiles(n, moves) {
  const won = Array(n + 1).fill(false), lost = [];
  for (let pile = 0; pile <= n; pile++) {
    for (const take of moves) {
      if (take > pile) break;
      if (!won[pile - take]) won[pile] = true;
    }
    if (!won[pile]) lost.push(pile);
  }
  return lost;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for a short rule', text: 'With all numbers from 1 to k the lost piles are the multiples of k + 1. As soon as a number is missing, this is over. Make the table first, and look for a pattern in it afterwards.', wrong: 'Uses the rule for all numbers up to the largest', shows: { n: 9, moves: [2, 5] } },
    { title: 'Mixing up one and all', text: 'For a win a single good move is enough, because you choose it. For a loss all moves have to be bad. Whoever turns these two words round gets a table that is right at the beginning only.', wrong: 'Wants every move to be good', shows: { n: 7, moves: [1, 6] } },
    { title: 'Reading the mark of a pile below 0', text: 'In JavaScript `won[-3]` is no error but an empty value, and empty counts like lost. Python reads from the end of the list, Java stops with an error. Ask first whether the number fits.', wrong: 'Takes more than there is', shows: { n: 4, moves: [6, 9] } },
    { title: 'Forgetting the piles where nothing fits', text: 'The game does not only end at 0. If 3 is the smallest number, 1 and 2 are lost as well, and the piles above them are won because of it.', wrong: 'Knows only the empty pile as an end', shows: { n: 5, moves: [3] } },
  ],
  questions: [
    { q: 'Does the pattern of lost piles repeat?', a: 'Yes, sooner or later, for every fixed list of numbers. A mark depends only on the marks of the last m piles, if m is the largest number. There are only so many ways to fill m marks, so one of them comes back, and from then on everything repeats.' },
    { q: 'How do I find the winning move too?', a: 'Keep the number that led to the lost pile when you mark a pile as won. Or look for it when you need it: try each allowed number, and take one that leaves a lost pile.' },
    { q: 'What if whoever cannot move wins?', a: 'Then mark all piles without a move as won, and leave the rest of the table as it is. The marks come out quite differently, not just the other way round.' },
    { q: 'And if there are several piles?', a: 'Then won and lost are not enough, as you can answer in another pile. Each pile gets a number instead, the smallest one that no move reaches, and these numbers are combined with XOR.' },
    { q: 'Why is this called dynamic programming?', a: 'Because the answer for a pile is put together from the answers for smaller piles, and each of them is worked out once and kept. Games are a good place to meet the idea, as there is nothing to add up, only yes and no.' },
  ],
  related: ['take-one-to-k-stones', 'take-a-square-number', 'piles-with-allowed-moves', 'smallest-number-that-cannot-be-reached', 'token-on-a-network-of-arrows', 'which-amounts-can-be-paid-exactly'],
}
