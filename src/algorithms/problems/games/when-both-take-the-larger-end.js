const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const BOWLS = { type: 'row', bars: true, label: 'strawberries in each bowl', index: false }
const NAMES = ['Lea', 'Tom']
// Who gets which bowl, in the order in which they are taken
function course(bowls) {
  const list = []
  for (let left = 0, right = bowls.length - 1; left <= right;) list.push(bowls[left] >= bowls[right] ? left++ : right--)
  return list
}
const tones = (taken) => ({ good: taken.filter((_, k) => k % 2 === 0), pair: taken.filter((_, k) => k % 2 === 1) })

export default {
  rank: 23011,
  title: 'When both take the larger end',
  also: ['greedy game from both ends', 'take the larger end card', 'simulate a card game with two pointers', 'points of both players'],
  level: 'easy',
  sections: ['two-pointers'],
  parts: { games: 'score-and-chance' },
  tags: ['two pointers', 'simulation', 'greedy'],
  topics: ['arrays'],
  about: 'Bowls of strawberries stand in a row. Two children in turn grab the fuller one of the two end bowls. How many does each of them get?',

  task: [
    'Bowls of strawberries stand in a row on a long table. The list `bowls` says how many strawberries are in each of them, from left to right. Lea and Tom take turns, and Lea begins.',
    'In a turn a child compares the two bowls at the ends of the row and takes the fuller one. If both are equally full, it takes the **left** one. If only one bowl is left, it takes that one. An empty bowl counts like any other. They do this every time and never think about what the other one can take next.',
    'Return two numbers: how many strawberries Lea has when the table is empty, and how many Tom has.',
  ],
  call: {
    name: 'bothShares',
    takes: { bowls: { type: 'int[]', label: 'Strawberries in each bowl', min: 0, max: 10000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { bowls: [5, 8, 3, 2, 6] }, out: [16, 8], why: 'Lea takes the 6 on the right, Tom the 5 on the left. Now the 8 stands at an end, and Lea takes it. Tom gets the 3, and the 2 is left for Lea.' },
    { in: { bowls: [4, 9, 1, 4] }, out: [8, 10], why: 'Both ends have 4, so Lea takes the left one. That opens the 9 for Tom. Then Lea gets the other 4 and Tom the 1.' },
    { in: { bowls: [7] }, out: [7, 0], why: 'There is only one bowl, and Lea begins.' },
  ],
  limits: [
    { is: '1 to 200,000 bowls', so: 'Whoever searches for the ends of the row again in each turn needs up to 20 billion looks.' },
    { is: '0 to 10,000 strawberries in a bowl', so: 'Together that is 2 billion at most, which fits into 32 bits.' },
  ],
  hints: [
    'Play sample 1 with pieces of paper. Which bowls do you look at in each turn?',
    'You need not take bowls out of the list. What is left is always one connected part of it. Which two numbers describe it?',
    'After a turn only one of the two ends moves. When is the last bowl gone?',
  ],
  asks: {
    views: { bowls: BOWLS },
    *steps({ bowls }) {
      const draw = (say, tone = {}) => ({ say, bowls: { cells: bowls, tone } })
      yield draw('Five bowls of strawberries. Lea and Tom take turns, and Lea begins.')
      yield draw('Only the two bowls at the ends count: 5 on the left and 6 on the right. Lea takes the fuller one, the 6.', { now: [0], good: [4] })
      yield draw('The bowl with 8 is the fullest of all, but it does not stand at an end yet.', { bad: [1], gone: [4] })
      yield draw('Tom compares 5 and 2 and takes the 5. He does not notice that this opens the 8 for Lea.', { pair: [0], now: [3], gone: [4] })
      yield draw('In the end Lea has 6 + 8 + 2 = 16 and Tom has 5 + 3 = 8. Return both numbers, Lea’s first.', tones(course(bowls)).good.length ? { good: [4, 1, 3], pair: [0, 2] } : {})
    },
  },
  hidden: [
    { name: 'One last bowl', in: { bowls: [2, 8, 5] }, breaks: 'Stopping when both ends are the same bowl. That one still has to be taken, here by Lea.', catches: ['Leaves the last bowl on the table'] },
    { name: 'Equally full at both ends', in: { bowls: [3, 7, 2, 3] }, breaks: 'Taking the right bowl when both are equally full. Then the 7 would go to Lea and not to Tom.', catches: ['Takes the right one when both are equal'] },
    { name: 'A tie with a full bowl behind it', in: { bowls: [2, 6, 1, 1, 2] }, breaks: 'Choosing any of two equal bowls. Here the left one opens the 6 for Tom, and the right one opens a 1.', catches: ['Takes the right one when both are equal'] },
    { name: 'Empty bowls', in: { bowls: [0, 6, 0] }, breaks: 'Leaving out empty bowls. Lea has to spend her turn on one of them, and so the 6 goes to Tom.', catches: ['Takes the fullest bowl of all'] },
    { name: 'The fullest in the middle', in: { bowls: [1, 9, 2] }, breaks: 'Taking the fullest bowl of the whole row. Lea cannot reach the 9 in her first turn.', catches: ['Takes the fullest bowl of all'] },
    { name: 'Fewer and fewer', in: { bowls: [9, 7, 4, 2] }, breaks: 'Handing out both ends at once, the fuller one to Lea. Tom may compare as well, and he takes the 7 and not the 2.', catches: ['Hands out both ends at once'] },
    { name: 'More and more', in: { bowls: [1, 2, 4, 8, 16] }, breaks: 'Giving everything from the left to Lea and everything from the right to Tom. All bowls are taken from the right, in turns.', catches: ['Left bowls for Lea, right ones for Tom'] },
    { name: 'All equally full', in: { bowls: [6, 6, 6, 6, 6] }, breaks: 'Forgetting the fifth bowl. Lea has one turn more than Tom when the number of bowls is odd.', catches: ['Leaves the last bowl on the table'] },
    { name: 'A single bowl', in: { bowls: [10000] }, breaks: 'Returning one number only, or nothing for Tom. He gets 0 strawberries, but he is part of the answer.', catches: ['Leaves the last bowl on the table'] },
    { name: 'Two thousand bowls', size: 2000, make: 'random', breaks: 'A slip that a handful of bowls does not show, such as a turn that is counted twice.', catches: ['Hands out both ends at once'] },
    { name: 'Most bowls, fewer and fewer', size: 200000, make: (r, n) => ({ bowls: upTo(n).map((i) => 10000 - Math.floor((i * 9999) / n)) }), breaks: 'Searching for the left end from the very beginning in each turn. All bowls go from the left, so the way gets longer and longer.', catches: ['cross-off', 'Hands out both ends at once'] },
    { name: 'Most bowls, more and more', size: 200000, make: (r, n) => ({ bowls: upTo(n).map((i) => 1 + Math.floor((i * 9999) / n)) }), breaks: 'The same search from the other side. Here every bowl goes from the right.', catches: ['cross-off', 'Left bowls for Lea, right ones for Tom'] },
    { name: 'Most bowls, nearly all alike', size: 200000, make: (r, n) => ({ bowls: upTo(n).map((i) => (i === 1 ? 9000 : 5)) }), breaks: 'Taking the right one of two equal bowls. The only full bowl stands behind the first one and goes to Tom in the second turn.', catches: ['cross-off', 'Takes the right one when both are equal'] },
    { name: 'Most bowls, by chance', size: 200000, make: 'random', breaks: 'Small slips that need many turns to show, and bowls that are taken in the wrong order.', catches: ['cross-off', 'Takes the fullest bowl of all'] },
    { name: 'Most strawberries', size: 200000, make: (r, n) => ({ bowls: Array(n).fill(10000) }), breaks: 'Sums that do not fit. Each of the two gets a billion strawberries.', catches: ['cross-off'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ bowls: r.ints(n, 0, n > 8 ? 10000 : 9) }),
  worst: (n) => ({ bowls: upTo(n).map((i) => n - i) }),

  approaches: [
    {
      id: 'cross-off',
      name: 'Cross off bowls and look for the ends again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'In each turn the walk goes over all bowls that are crossed off already. If they all go from the left, that is n² / 2 steps, 20 billion for 200,000 bowls.',
      idea: [
        'Keep a mark for each bowl that is taken. In each turn walk from the left to the first bowl without a mark, and from the right as well. These two are the ends.',
        'Compare them, mark the fuller one and add it to the one whose turn it is. In turns 1, 3, 5 that is Lea, in the others Tom.',
      ],
      right: 'The first bowl without a mark from the left is the left end of what is still there, and the same is true on the right. So every turn compares the right two bowls. There are as many turns as bowls, and each of them takes one bowl, so nothing is left and nothing is taken twice.',
      use: 'For a short row, or if bowls could also vanish from the middle.',
      views: { bowls: BOWLS },
      *steps({ bowls }) {
        const order = course(bowls), got = [0, 0]
        yield { at: 'begin', say: `${bowls.length === 1 ? '1 bowl stands' : `${bowls.length} bowls stand`} on the table, and none is crossed off.`, vars: {}, bowls: { cells: bowls } }
        for (const [turn, i] of order.entries()) {
          const gone = order.slice(0, turn), rest = upTo(bowls.length).filter((k) => !gone.includes(k)), left = rest[0], right = rest.at(-1), who = turn % 2
          const passed = gone.length
          got[who] += bowls[i]
          yield { at: ['search', i === left ? 'left' : 'right'], say: `${left === right ? `Only the ${bowls[i]} is not crossed off.` : `${turn ? `${passed} ${passed === 1 ? 'is' : 'are'} crossed off. ` : ''}The ends are ${bowls[left]} and ${bowls[right]}.`} ${NAMES[who]} takes the ${bowls[i]}${bowls[left] === bowls[right] && left !== right ? ' on the left' : ''} and has ${got[who]}.`, vars: { turn }, bowls: { cells: bowls, tone: { gone, now: [left, right].filter((k) => k !== i), [who ? 'pair' : 'good']: [i] } } }
        }
        yield { at: 'end', say: `All bowls are crossed off. Lea has ${got[0]}, Tom has ${got[1]}.`, vars: {}, bowls: { cells: bowls, tone: tones(order) } }
        return got
      },
      code: {
        python: `
def both_shares(bowls):
    n = len(bowls)
    taken = [False] * n                              #@ begin
    shares = [0, 0]                                  #@ begin
    for turn in range(n):
        left, right = 0, n - 1                       #@ search
        while taken[left]:                           #@ search
            left += 1                                #@ search
        while taken[right]:                          #@ search
            right -= 1                               #@ search
        if bowls[left] >= bowls[right]:              #@ search
            best = left                              #@ left
        else:
            best = right                             #@ right
        taken[best] = True                           #@ search
        shares[turn % 2] += bowls[best]              #@ search
    return shares                                    #@ end
`,
        js: `
function bothShares(bowls) {
  const n = bowls.length;
  const taken = Array(n).fill(false);                //@ begin
  const shares = [0, 0];                             //@ begin
  for (let turn = 0; turn < n; turn++) {
    let left = 0, right = n - 1, best;               //@ search
    while (taken[left]) left++;                      //@ search
    while (taken[right]) right--;                    //@ search
    if (bowls[left] >= bowls[right]) best = left;    //@ search left
    else best = right;                               //@ right
    taken[best] = true;                              //@ search
    shares[turn % 2] += bowls[best];                 //@ search
  }
  return shares;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] bothShares(int[] bowls) {
    int n = bowls.length;
    boolean[] taken = new boolean[n];                //@ begin
    int[] shares = new int[2];                       //@ begin
    for (int turn = 0; turn < n; turn++) {
      int left = 0, right = n - 1, best;             //@ search
      while (taken[left]) left++;                    //@ search
      while (taken[right]) right--;                  //@ search
      if (bowls[left] >= bowls[right]) best = left;  //@ search left
      else best = right;                             //@ right
      taken[best] = true;                            //@ search
      shares[turn % 2] += bowls[best];               //@ search
    }
    return shares;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bothShares(const vector<int>& bowls) {
  int n = bowls.size();
  vector<char> taken(n, 0);                          //@ begin
  vector<int> shares(2, 0);                          //@ begin
  for (int turn = 0; turn < n; turn++) {
    int left = 0, right = n - 1, best;               //@ search
    while (taken[left]) left++;                      //@ search
    while (taken[right]) right--;                    //@ search
    if (bowls[left] >= bowls[right]) best = left;    //@ search left
    else best = right;                               //@ right
    taken[best] = 1;                                 //@ search
    shares[turn % 2] += bowls[best];                 //@ search
  }
  return shares;                                     //@ end
}
`,
      },
    },
    {
      id: 'two-pointers',
      name: 'Keep a finger on each end',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each turn is one comparison and moves one finger by one place. With n bowls there are n turns.',
      idea: [
        'What stands on the table is always one piece of the row without gaps, because bowls only go from the ends. So two places are enough to describe it: `left` and `right`.',
        'In each turn compare the two bowls there. If the left one is taken, `left` moves one place to the right. If the right one is taken, `right` moves one place to the left.',
        'When both fingers are on the same bowl, it is the last one, and it has to be taken too. Only when they have passed each other is the table empty.',
      ],
      right: 'At the start the fingers are on the two end bowls. A turn takes one of them, and the finger there moves on to the bowl that stands at the end now. So they are on the right two bowls in every turn. Each turn brings the fingers one place closer, so after n turns they have passed each other and every bowl was taken once.',
      use: 'Whenever something is only ever taken from the two ends. It is the same pair of pointers as in many questions about sorted lists.',
      views: { bowls: BOWLS },
      *steps({ bowls }) {
        const shares = [0, 0], taken = []
        let left = 0, right = bowls.length - 1, turn = 0
        const at = () => (left > right ? {} : { left, right })
        yield { at: 'begin', say: `Put one finger on the first bowl and one on the last${left === right ? ', which is the same one here' : ''}. Lea begins.`, vars: { shares: `${shares}` }, bowls: { cells: bowls, at: at() } }
        while (left <= right) {
          const [l, r] = [bowls[left], bowls[right]], fromLeft = l >= r, i = fromLeft ? left : right, one = left === right, gone = [...taken], who = NAMES[turn % 2]
          shares[turn % 2] += bowls[i]
          const pointers = at()
          if (fromLeft) left++; else right--
          const say = one ? `Both fingers are on the same bowl, the last one. ${who} takes the ${l}.`
            : l === r ? `${l} on both sides, so ${who} takes the left one. The left finger moves on.`
              : `${l} or ${r}? ${who} takes the ${bowls[i]}, and the ${fromLeft ? 'left' : 'right'} finger moves on.`
          yield { at: ['compare', fromLeft ? 'left' : 'right', 'next'], say, vars: { turn: turn + 1, shares: `${shares}` }, bowls: { cells: bowls, at: left <= right ? at() : pointers, tone: { gone, [turn % 2 ? 'pair' : 'good']: [i] } } }
          taken.push(i)
          turn++
        }
        yield { at: 'end', say: `The fingers have passed each other, so the table is empty. Lea has ${shares[0]}, Tom has ${shares[1]}.`, vars: { shares: `${shares}` }, bowls: { cells: bowls, at: {}, tone: tones(taken) } }
        return shares
      },
      code: {
        python: `
def both_shares(bowls):
    shares = [0, 0]                                  #@ begin
    left, right = 0, len(bowls) - 1                  #@ begin
    turn = 0                                         #@ begin
    while left <= right:
        if bowls[left] >= bowls[right]:              #@ compare
            shares[turn % 2] += bowls[left]          #@ left
            left += 1                                #@ left
        else:
            shares[turn % 2] += bowls[right]         #@ right
            right -= 1                               #@ right
        turn += 1                                    #@ next
    return shares                                    #@ end
`,
        js: `
function bothShares(bowls) {
  const shares = [0, 0];                             //@ begin
  let left = 0, right = bowls.length - 1;            //@ begin
  let turn = 0;                                      //@ begin
  while (left <= right) {
    if (bowls[left] >= bowls[right]) {               //@ compare
      shares[turn % 2] += bowls[left];               //@ left
      left++;                                        //@ left
    } else {
      shares[turn % 2] += bowls[right];              //@ right
      right--;                                       //@ right
    }
    turn++;                                          //@ next
  }
  return shares;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] bothShares(int[] bowls) {
    int[] shares = new int[2];                       //@ begin
    int left = 0, right = bowls.length - 1;          //@ begin
    int turn = 0;                                    //@ begin
    while (left <= right) {
      if (bowls[left] >= bowls[right]) {             //@ compare
        shares[turn % 2] += bowls[left];             //@ left
        left++;                                      //@ left
      } else {
        shares[turn % 2] += bowls[right];            //@ right
        right--;                                     //@ right
      }
      turn++;                                        //@ next
    }
    return shares;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bothShares(const vector<int>& bowls) {
  vector<int> shares(2, 0);                          //@ begin
  int left = 0, right = (int)bowls.size() - 1;       //@ begin
  int turn = 0;                                      //@ begin
  while (left <= right) {
    if (bowls[left] >= bowls[right]) {               //@ compare
      shares[turn % 2] += bowls[left];               //@ left
      left++;                                        //@ left
    } else {
      shares[turn % 2] += bowls[right];              //@ right
      right--;                                       //@ right
    }
    turn++;                                          //@ next
  }
  return shares;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the fullest bowl of all',
      js: `
function bothShares(bowls) {
  const shares = [0, 0];
  bowls.slice().sort((a, b) => b - a).forEach((bowl, i) => { shares[i % 2] += bowl; });
  return shares;
}
`,
    },
    {
      name: 'Hands out both ends at once',
      js: `
function bothShares(bowls) {
  const shares = [0, 0];
  let left = 0, right = bowls.length - 1;
  while (left < right) {
    shares[0] += Math.max(bowls[left], bowls[right]);
    shares[1] += Math.min(bowls[left], bowls[right]);
    left++;
    right--;
  }
  if (left === right) shares[0] += bowls[left];
  return shares;
}
`,
    },
    {
      name: 'Left bowls for Lea, right ones for Tom',
      js: `
function bothShares(bowls) {
  const shares = [0, 0];
  let left = 0, right = bowls.length - 1;
  while (left <= right) {
    if (bowls[left] >= bowls[right]) shares[0] += bowls[left++];
    else shares[1] += bowls[right--];
  }
  return shares;
}
`,
    },
    {
      name: 'Takes the right one when both are equal',
      js: `
function bothShares(bowls) {
  const shares = [0, 0];
  let left = 0, right = bowls.length - 1, turn = 0;
  while (left <= right) {
    shares[turn % 2] += bowls[left] > bowls[right] ? bowls[left++] : bowls[right--];
    turn++;
  }
  return shares;
}
`,
    },
    {
      name: 'Leaves the last bowl on the table',
      js: `
function bothShares(bowls) {
  const shares = [0, 0];
  let left = 0, right = bowls.length - 1, turn = 0;
  while (left < right) {
    shares[turn % 2] += bowls[left] >= bowls[right] ? bowls[left++] : bowls[right--];
    turn++;
  }
  return shares;
}
`,
    },
  ],
  mistakes: [
    { title: 'Sorting the bowls', text: 'If all bowls were free, both would take the fullest one each time, and a sorted list would do. Here a full bowl in the middle has to wait until it stands at an end.', wrong: 'Takes the fullest bowl of all', shows: { bowls: [1, 9, 2] } },
    { title: 'Ending the loop too early', text: 'With `left < right` the loop stops when both fingers are on the same bowl. Nobody has taken that one yet. The condition has to be `left <= right`.', wrong: 'Leaves the last bowl on the table', shows: { bowls: [2, 8, 5] } },
    { title: 'Any order for equal ends', text: 'It looks as if the choice between two equal bowls did not matter. But it decides which bowl stands at the end next, and that changes both sums.', wrong: 'Takes the right one when both are equal', shows: { bowls: [3, 7, 2, 3] } },
    { title: 'Two bowls in one turn', text: 'After Lea has taken a bowl, a new one stands at that end. Tom compares with the new one and does not have to take what Lea left.', wrong: 'Hands out both ends at once', shows: { bowls: [9, 7, 4, 2] } },
  ],
  questions: [
    { q: 'Is it clever to take the fuller bowl each time?', a: 'No. In the row 1, 2, 9, 4 Lea takes the 4, and then the 9 is free for Tom. If she takes the 1 first, Tom grabs the 4 in his simple way, and she gets the 9. Finding the best move needs a look at everything that is left.' },
    { q: 'How would the best play be found?', a: 'With a table over all pieces of the row, from short ones to long ones. For each piece it holds the lead of the one who moves. That takes n² steps and is a question of its own.' },
    { q: 'Why not take the bowls out of the list?', a: 'Taking out the first entry of a list moves all others one place in most languages. That is as slow as searching for the ends each time. Two numbers that move cost nothing.' },
    { q: 'Who gets more in the end?', a: 'Nobody can say that in general. Lea has the first choice and one turn more if the number of bowls is odd, but a full bowl may open at the wrong moment.' },
  ],
  related: ['take-from-either-end', 'best-k-cards-from-both-ends', 'left-end-for-one-right-end-for-the-other', 'same-pieces-from-both-ends'],
}
