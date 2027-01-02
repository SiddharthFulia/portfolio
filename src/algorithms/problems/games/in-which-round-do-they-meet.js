const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const powerUpTo = (n) => 2 ** Math.max(1, Math.floor(Math.log2(n) + 1e-9))
const half = (x) => Math.ceil(x / 2)
const TREE = { type: 'tree', label: 'the list, above it the matches' }
// The plan of the cup, the final on top. Each place shows its number in its own round, filled up to a certain round
const firstAt = (round, rounds) => 2 ** (rounds - round) - 1
function plan(players, upto, marks = {}, at) {
  const rounds = Math.log2(players), cells = []
  for (let round = rounds; round >= 0; round--) for (const i of upTo(2 ** (rounds - round))) cells.push(round <= upto ? i + 1 : '')
  const place = ([round, number]) => firstAt(round, rounds) + number - 1
  return { cells, kids: cells.map((_, i) => (2 * i + 2 < cells.length ? [2 * i + 1, 2 * i + 2] : [])), root: 0, tone: Object.fromEntries(Object.entries(marks).map(([k, list]) => [k, [...new Set(list.map(place))]])), ...(at ? { at: Object.fromEntries(Object.entries(at).map(([k, p]) => [k, place(p)])) } : {}) }
}

export default {
  rank: 23010,
  title: 'In which round do they meet',
  known: ['Lowest common ancestor'],
  also: ['knockout tournament round', 'when do two players meet in a bracket', 'cup draw', 'tournament tree'],
  level: 'easy',
  sections: ['bits', 'binary-trees'],
  parts: { games: 'score-and-chance' },
  tags: ['maths', 'tree', 'simulation', 'bit tricks'],
  topics: ['trees'],
  about: 'Two sisters enter the same table tennis cup and beat everybody else. Their places in the list of players tell in which round they meet.',

  task: [
    'A table tennis cup has `players` players, always a power of two: 2, 4, 8, 16 and so on. They stand in a list with the numbers 1, 2, 3 and so on. In the first round 1 plays against 2, 3 against 4, 5 against 6, and so on. Whoever loses is out.',
    'The winners stay in the order of the list. For the next round they are paired in the same way: the first with the second, the third with the fourth. That goes on until one is left.',
    'Two sisters have the numbers `first` and `second`. They beat everybody else, so sooner or later they play against each other. Return the number of that round. The first round is 1.',
  ],
  call: {
    name: 'meetingRound',
    takes: {
      players: { type: 'long', label: 'Players in the cup', min: 2, max: 1125899906842624, most: 16 },
      first: { type: 'long', label: 'Number of one sister', min: 1, max: 1125899906842624, most: 16 },
      second: { type: 'long', label: 'Number of the other one', min: 1, max: 1125899906842624, most: 16 },
    },
    gives: 'int',
    valid: ({ players, first, second }) => (2 ** Math.round(Math.log2(players)) !== players ? 'The number of players has to be a power of two.' : first > players || second > players ? 'There is no player with such a large number.' : first === second ? 'The sisters have two different numbers.' : undefined),
  },
  examples: [
    { in: { players: 8, first: 5, second: 4 }, out: 3, why: 'They stand next to each other in the list, but 4 plays against 3 and 5 against 6. The sisters are in different halves of the cup, so they only meet in the final, and that is round 3.' },
    { in: { players: 8, first: 5, second: 8 }, out: 2, why: 'In round 1 they beat 6 and 7. After that they are the third and the fourth of those who are left, and these two play against each other.' },
    { in: { players: 2, first: 2, second: 1 }, out: 1, why: 'There is only one match in this cup.' },
  ],
  limits: [
    { is: '2 to 1,125,899,906,842,624 players', so: 'That is 2 to the power of 50. Nobody can keep a list of that length, but the cup has only 50 rounds.' },
    { is: 'Two different numbers, in any order', met: ({ first, second }) => first > second, so: 'The first number may be the larger one.' },
  ],
  hints: [
    'Player 7 wins in round 1. Which place does he have among the winners? And player 8, if he wins instead?',
    'Number the matches of a round from left to right. What does the number of your match have to do with your place in the next round?',
    'When do two players stand in the same match? Go up round by round until that is the case.',
  ],
  asks: {
    views: { cup: TREE },
    *steps({ players, first, second }) {
      yield { say: 'Eight players stand in the list, the sisters have the numbers 5 and 4.', cup: plan(players, 0, { now: [[0, first], [0, second]] }) }
      yield { say: 'In round 1 neighbours play: 1 against 2, 3 against 4, 5 against 6, 7 against 8. So the sisters do not meet yet.', cup: plan(players, 0, { pair: [[1, 2], [1, 3]], now: [[0, first], [0, second]] }) }
      yield { say: 'Four winners are left. They keep their order and are paired again, two and two.', cup: plan(players, 0, { pair: [[2, 1], [2, 2]] }) }
      yield { say: 'Both sisters win their matches, one in the left half of the cup and the other one in the right half.', cup: plan(players, 0, { kept: [[0, 4], [1, 2], [2, 1]], good: [[0, 5], [1, 3], [2, 2]] }) }
      yield { say: 'So they play the final against each other. That is round 3, so return 3.', cup: plan(players, 0, { good: [[3, 1]], now: [[0, first], [0, second]] }) }
    },
  },
  hidden: [
    { name: 'The smallest cup', in: { players: 2, first: 1, second: 2 }, breaks: 'Counting the rounds from 0. The first round is 1, and there is no other one here.' },
    { name: 'Neighbours, but not a pair', in: { players: 4, first: 2, second: 3 }, breaks: 'Believing that neighbours in the list meet at once. 2 plays against 1, and 3 plays against 4.', catches: ['Goes by the distance in the list', 'Forgets that the list begins with 1', 'Stops when they are neighbours'] },
    { name: 'The end of the list', in: { players: 8, first: 8, second: 7 }, breaks: 'Halving 8 and 7 and rounding down. That gives 4 and 3, although the two share the last match of round 1.', catches: ['Forgets that the list begins with 1'] },
    { name: 'Both in the left half', in: { players: 16, first: 1, second: 4 }, breaks: 'Assuming that the strongest two always meet in the final. Both begin in the same quarter here.', catches: ['Always says the final'] },
    { name: 'Three places apart', in: { players: 8, first: 2, second: 5 }, breaks: 'Going by the distance. Players 1 and 4 are three places apart as well and meet in round 2, but 2 and 5 only in round 3.', catches: ['Goes by the distance in the list'] },
    { name: 'Across a border', in: { players: 16, first: 11, second: 6 }, breaks: 'Going by the distance of 5, which would mean round 3. The border between the halves lies between them.', catches: ['Goes by the distance in the list', 'Stops when they are neighbours'] },
    { name: 'A cup with 1,024 players', size: 1024, make: 'random', breaks: 'A rule that was only tried out with four or eight players.' },
    { name: 'The largest cup, both ends', size: 1125899906842624, make: (r, n) => ({ players: powerUpTo(n), first: 1, second: powerUpTo(n) }), want: () => 50, breaks: 'Writing down all players. There are more than a million times a billion of them.', catches: ['play-the-whole-cup', 'Uses operators that only know 32 bits'] },
    { name: 'The largest cup, around the middle', size: 1125899906842624, make: (r, n) => ({ players: powerUpTo(n), first: powerUpTo(n) / 2 + 1, second: powerUpTo(n) / 2 }), want: () => 50, breaks: 'Numbers cut down to 32 bits. The two differ in every one of 50 bits if you count from 0.', catches: ['play-the-whole-cup', 'Uses operators that only know 32 bits', 'Goes by the distance in the list'] },
    { name: 'The largest cup, a small corner', size: 1125899906842624, make: (r, n) => ({ players: powerUpTo(n), first: powerUpTo(n) - 3, second: powerUpTo(n) }), want: () => 2, breaks: 'Assuming that such a large cup must bring them together late. They stand at the very end and meet in round 2.', catches: ['play-the-whole-cup', 'Always says the final'] },
    { name: 'A large cup, somewhere', size: 1125899906842624, make: 'random', want: ({ first, second }) => { let [a, b, round] = [BigInt(first) - 1n, BigInt(second) - 1n, 0]; for (let x = a ^ b; x; x >>= 1n) round++; return round }, breaks: 'A mistake that only shows with numbers of 15 digits.', catches: ['play-the-whole-cup', 'Uses operators that only know 32 bits'] },
  ],
  random: (r, n = r.pick([2, 4, 8, 16, 16])) => { const players = powerUpTo(n), first = r.int(1, players), step = r.int(1, players - 1); return { players, first, second: ((first - 1 + step) % players) + 1 } },
  worst: (n) => ({ players: powerUpTo(n), first: 1, second: powerUpTo(n) }),

  approaches: [
    {
      id: 'play-the-whole-cup',
      name: 'Play the whole cup with a list',
      time: 'O(n)', space: 'O(n)',
      cost: 'All n players stand in a list. Round 1 has n / 2 matches, the next one half as many, and together there are fewer than n.',
      idea: [
        'Write down all numbers in a list and play round after round. Go through the list in pairs and write the winner of each pair into a new list.',
        'If one of the sisters is in a pair, she wins. If neither is, it does not matter who wins. As soon as both are in the same pair, you have the round.',
      ],
      right: 'The program follows the rules word by word. The sisters win every match against others, so both are still in the list until they meet. In every round the list is halved, so in the end only two are left, and these would have to be the sisters. So they do meet.',
      use: 'For a real cup with some hundred players, and when the whole plan is wanted anyway.',
      views: { field: { type: 'row', label: 'who is still in', index: false }, cup: TREE },
      *steps({ players, first, second }) {
        let field = upTo(players).map((i) => i + 1), round = 1
        const isHers = (x) => x === first || x === second
        const where = () => [first, second].map((x) => field.indexOf(x))
        // The way of both sisters through the plan so far
        const ways = (upto) => { const list = []; for (let [a, b, r] = [first, second, 0]; r <= upto; [a, b, r] = [half(a), half(b), r + 1]) list.push([r, a], [r, b]); return list }
        yield { at: 'begin', say: `All ${players} players stand in the list. The sisters are ${first} and ${second}.`, vars: { round }, field: { cells: field, tone: { now: where() } }, cup: plan(players, 0, { now: ways(0) }) }
        for (;;) {
          const pairs = field.length / 2, k = upTo(pairs).find((i) => isHers(field[2 * i]) && isHers(field[2 * i + 1]))
          if (k !== undefined) {
            yield { at: 'meet', say: `Round ${round}: ${field[2 * k]} and ${field[2 * k + 1]} are a pair now. The sisters meet, so return ${round}.`, vars: { round }, field: { cells: field, tone: { good: [2 * k, 2 * k + 1] } }, cup: plan(players, 0, { kept: ways(round - 1), good: [[round, k + 1]] }) }
            return round
          }
          const spots = where(), rivals = spots.map((i) => (i % 2 ? i - 1 : i + 1))
          yield { at: 'play', say: `Round ${round}: ${first} plays against ${field[rivals[0]]}, and ${second} against ${field[rivals[1]]}. Both sisters win.${pairs > 2 ? ' Of the other pairs take anybody.' : ''}`, vars: { round }, field: { cells: field, tone: { now: spots, bad: rivals } }, cup: plan(players, 0, { kept: ways(round - 1), now: [[round, half(spots[0] + 1)], [round, half(spots[1] + 1)]] }) }
          field = upTo(pairs).map((i) => (isHers(field[2 * i + 1]) ? field[2 * i + 1] : field[2 * i]))
          round++
          yield { at: 'next', say: `${field.length} players are left, in the same order as before.`, vars: { round }, field: { cells: field, tone: { now: where() } }, cup: plan(players, 0, { kept: ways(round - 1) }) }
        }
      },
      code: {
        python: `
def meeting_round(players, first, second):
    field = list(range(1, players + 1))              #@ begin
    sisters = (first, second)                        #@ begin
    round = 1                                        #@ begin
    while True:
        winners = []                                 #@ play
        for i in range(0, len(field), 2):
            left, right = field[i], field[i + 1]     #@ play meet
            if left in sisters and right in sisters:
                return round                         #@ meet
            winners.append(right if right in sisters else left)   #@ play
        field = winners                              #@ next
        round += 1                                   #@ next
`,
        js: `
function meetingRound(players, first, second) {
  let field = [];                                    //@ begin
  for (let i = 1; i <= players; i++) field.push(i);   //@ begin
  let round = 1;                                     //@ begin
  while (true) {
    const winners = [];                              //@ play
    for (let i = 0; i < field.length; i += 2) {
      const left = field[i], right = field[i + 1];   //@ play meet
      const leftIs = left === first || left === second;      //@ play meet
      const rightIs = right === first || right === second;   //@ play meet
      if (leftIs && rightIs) return round;           //@ meet
      winners.push(rightIs ? right : left);          //@ play
    }
    field = winners;                                 //@ next
    round++;                                         //@ next
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int meetingRound(long players, long first, long second) {
    List<Long> field = new ArrayList<>();            //@ begin
    for (long i = 1; i <= players; i++) field.add(i);   //@ begin
    int round = 1;                                   //@ begin
    while (true) {
      List<Long> winners = new ArrayList<>();        //@ play
      for (int i = 0; i < field.size(); i += 2) {
        long left = field.get(i), right = field.get(i + 1);   //@ play meet
        boolean leftIs = left == first || left == second;     //@ play meet
        boolean rightIs = right == first || right == second;  //@ play meet
        if (leftIs && rightIs) return round;         //@ meet
        winners.add(rightIs ? right : left);         //@ play
      }
      field = winners;                               //@ next
      round++;                                       //@ next
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int meetingRound(long long players, long long first, long long second) {
  vector<long long> field;                           //@ begin
  for (long long i = 1; i <= players; i++) field.push_back(i);   //@ begin
  int round = 1;                                     //@ begin
  while (true) {
    vector<long long> winners;                       //@ play
    for (size_t i = 0; i < field.size(); i += 2) {
      long long left = field[i], right = field[i + 1];       //@ play meet
      bool leftIs = left == first || left == second;         //@ play meet
      bool rightIs = right == first || right == second;      //@ play meet
      if (leftIs && rightIs) return round;           //@ meet
      winners.push_back(rightIs ? right : left);     //@ play
    }
    field = winners;                                 //@ next
    round++;                                         //@ next
  }
}
`,
      },
    },
    {
      id: 'halve-both-numbers',
      name: 'Halve both numbers until they are equal',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each round is one halving for both numbers. Even the largest cup has only 50 rounds.',
      idea: [
        'Number the matches of round 1 from left to right. Players 1 and 2 are in match 1, players 3 and 4 in match 2. So player x is in match x / 2, rounded up.',
        'The winner of match 5 is the fifth of those who are left. So the number of the match is also the new place in the list, and in the next round you halve it again.',
        'The sisters meet in the round in which both halves are the same number, because then it is the same match. Nobody has to be written down for that.',
      ],
      right: 'Each match sends one player on, and the order stays. So in front of the winner of match k there are exactly k − 1 others, and k is the new place. This is true for both sisters in every round up to the one in which they meet. Two players are in the same match exactly if the numbers of their matches are equal. The first round in which that happens is the answer.',
      use: 'Always here. The same walk up finds where two branches of a tree come together when its places are numbered like this.',
      views: { cup: { type: 'tree', label: 'the plan, each match with its number' } },
      *steps({ players, first, second }) {
        let a = first, b = second, round = 0
        const way = [[0, a], [0, b]]
        const draw = (at, say, upto, marks) => ({ at, say, vars: { first: a, second: b, round }, cup: plan(players, upto, marks) })
        yield draw('begin', `The sisters stand on ${a} and ${b} in the list. No round has been played yet.`, 0, { now: [...way] })
        yield draw([], 'Now number the matches of each round from left to right, and do not look at who plays there.', Math.log2(players), { now: [...way] })
        while (a !== b) {
          const [x, y] = [a, b]
          a = half(a); b = half(b); round++
          const same = a === b
          yield draw('halve', `Round ${round}: ${x} plays in match ${a}, because ${x} / 2 ${x % 2 ? 'rounded up ' : ''}is ${a}. And ${y} plays in match ${b}.${same ? ' That is the same match.' : ` So they go on as number ${a} and number ${b}.`}`, Math.log2(players), { kept: [...way], [same ? 'good' : 'now']: [[round, a], [round, b]] })
          way.push([round, a], [round, b])
        }
        yield draw('end', `Both numbers are ${a} now. The two ways have come together after ${round} ${round === 1 ? 'halving' : 'halvings'}, so return ${round}.`, Math.log2(players), { kept: way.slice(0, -2), good: [[round, a]] })
        return round
      },
      code: {
        python: `
def meeting_round(players, first, second):
    round = 0                                        #@ begin
    while first != second:
        first = (first + 1) // 2                     #@ halve
        second = (second + 1) // 2                   #@ halve
        round += 1                                   #@ halve
    return round                                     #@ end
`,
        js: `
function meetingRound(players, first, second) {
  let round = 0;                                     //@ begin
  while (first !== second) {
    first = Math.ceil(first / 2);                    //@ halve
    second = Math.ceil(second / 2);                  //@ halve
    round++;                                         //@ halve
  }
  return round;                                      //@ end
}
`,
        java: `
class Solution {
  static int meetingRound(long players, long first, long second) {
    int round = 0;                                   //@ begin
    while (first != second) {
      first = (first + 1) / 2;                       //@ halve
      second = (second + 1) / 2;                     //@ halve
      round++;                                       //@ halve
    }
    return round;                                    //@ end
  }
}
`,
        cpp: `
int meetingRound(long long players, long long first, long long second) {
  int round = 0;                                     //@ begin
  while (first != second) {
    first = (first + 1) / 2;                         //@ halve
    second = (second + 1) / 2;                       //@ halve
    round++;                                         //@ halve
  }
  return round;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Goes by the distance in the list',
      js: `
function meetingRound(players, first, second) {
  const distance = Math.abs(first - second);
  let round = 0;
  for (let reach = 1; reach <= distance; reach *= 2) round++;
  return round;
}
`,
    },
    {
      name: 'Forgets that the list begins with 1',
      js: `
function meetingRound(players, first, second) {
  let round = 0;
  while (first !== second) {
    first = Math.floor(first / 2);
    second = Math.floor(second / 2);
    round++;
  }
  return round;
}
`,
    },
    {
      name: 'Always says the final',
      js: `
function meetingRound(players, first, second) {
  return Math.round(Math.log2(players));
}
`,
    },
    {
      name: 'Stops when they are neighbours',
      js: `
function meetingRound(players, first, second) {
  let round = 1;
  while (Math.abs(first - second) > 1) {
    first = Math.ceil(first / 2);
    second = Math.ceil(second / 2);
    round++;
  }
  return round;
}
`,
    },
    {
      name: 'Uses operators that only know 32 bits',
      js: `
function meetingRound(players, first, second) {
  return 32 - Math.clz32((first - 1) ^ (second - 1));
}
`,
    },
  ],
  mistakes: [
    { title: 'Neighbours are not always a pair', text: 'The pairs of round 1 are 1 and 2, 3 and 4, 5 and 6. So 2 and 3 stand side by side and may be as far apart in the plan as possible. What counts is not the distance but the border between two matches.', wrong: 'Goes by the distance in the list', shows: { players: 4, first: 2, second: 3 } },
    { title: 'Halving without rounding up', text: 'The list begins with 1. Players 7 and 8 share a match, and 7 / 2 rounded down is 3 while 8 / 2 is 4. Add 1 before you halve, or take 1 off both numbers at the start.', wrong: 'Forgets that the list begins with 1', shows: { players: 8, first: 8, second: 7 } },
    { title: 'Short operators for long numbers', text: 'In JavaScript `>>`, `|` and `^` cut their numbers down to 32 bits. For a cup with more than 2 billion players that can give a wrong round. Divide with `/` instead.' },
    { title: 'Stopping one round early', text: 'Two players who are first and second of those left do meet next. But second and third do not, although they are neighbours too.', wrong: 'Stops when they are neighbours', shows: { players: 16, first: 11, second: 6 } },
  ],
  questions: [
    { q: 'How does this work with bits?', a: 'Take 1 off both numbers, then halving cuts off the last bit. The sisters meet when all bits in which they differ are gone. So the round is the place of the highest bit in which the two numbers differ, counted from the right.' },
    { q: 'Why is the number of all players not needed?', a: 'It only says how many rounds there are. The sisters meet as soon as their ways come together, and a larger cup would not change that. It matters only for the list in the first approach.' },
    { q: 'How do I keep two strong players apart until the final?', a: 'Put one of them into the first half of the list and the other one into the second half. To keep four apart until the last four, give each of them a quarter of their own.' },
    { q: 'What has this to do with trees?', a: 'The plan of a cup is a tree with the final on top. The match in which two players meet is the lowest one that lies above both of them, their lowest common ancestor.' },
  ],
  related: ['winner-after-one-change', 'lowest-common-ancestor', 'copy-your-opponent'],
}
