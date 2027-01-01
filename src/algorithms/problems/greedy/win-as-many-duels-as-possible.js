const all = (list) => list.map((_, i) => i)
const winsOf = (mine, theirs) => all(mine).filter((i) => mine[i] > theirs[i])
const some = (n) => `${n} ${n === 1 ? 'duel' : 'duels'}`
const upwards = (list) => [...list].sort((a, b) => a - b)
// How many wins there can be, counted without a line-up: each of mine, from the weakest up, takes on their weakest one who is not beaten yet
const mostWins = (mine, theirs) => { const other = upwards(theirs); return upwards(mine).reduce((k, m) => (m > other[k] ? k + 1 : k), 0) }

export default {
  rank: 544,
  title: 'Win as many duels as you can',
  known: ["Tian Ji's horse race"],
  also: ['advantage shuffle', 'best line-up against a known one', 'maximum number of wins'],
  level: 'medium',
  sections: ['two-pointers'],
  tags: ['greedy', 'sorting', 'two pointers'],
  topics: ['greedy-knapsack', 'sorting'],
  about: 'Two teams, one duel for each pair, and the stronger one wins. The other line-up is known. How do you set up your own team?',

  task: [
    'Two table tennis clubs play against each other, with the same number of players. The strength of each player is a number. The other club has handed in its line-up: `theirs[i]` plays the duel number `i`. The strengths of your own players are in `mine`, in any order.',
    'The stronger one wins the duel. If both are equally strong, it is a draw, and nobody wins. Return your players in an order that wins as many duels as possible: the first number plays against `theirs[0]`, and so on. If several orders are equally good, each of them is right.',
  ],
  call: {
    name: 'bestLineup',
    takes: {
      mine: { type: 'int[]', label: 'My players', min: 1, max: 100000, least: 1, upTo: 10000, most: 7 },
      theirs: { type: 'int[]', label: 'Their line-up', min: 1, max: 100000, least: 1, upTo: 10000, most: 7 },
    },
    gives: 'int[]',
    valid({ mine, theirs }) {
      if (mine.length !== theirs.length) return `There are ${mine.length} players on one side and ${theirs.length} on the other. Both teams need the same number.`
    },
  },
  examples: [
    { in: { mine: [2, 4, 5, 1, 8], theirs: [9, 4, 3, 7, 6] }, out: [1, 5, 4, 8, 2], why: 'Duels 1, 2 and 3 are won. The 9 cannot be beaten, so the 1 plays there. Strongest against strongest would win none.' },
    { in: { mine: [3, 5, 7], theirs: [5, 7, 3] }, out: [7, 3, 5], why: 'Both teams are equally strong, and still two duels are won. Setting equals against equals would give three draws.' },
    { in: { mine: [6, 4, 2], theirs: [9, 5, 3] }, out: [2, 6, 4], why: 'Give up the first duel with the weakest player, and win the other two.' },
  ],
  limits: [
    { is: '1 to 10,000 players in each team', so: 'With 10 players there are 3.6 million line-ups already, so trying them all is no way.' },
    { is: 'Strengths from 1 to 100,000', so: 'Only the comparison counts. Winning by one point is as good as winning by a thousand.' },
  ],
  hints: [
    'Take the strongest player of the other club. Can anybody beat him? If not, one of yours will lose that duel. Which one would you miss the least?',
    'If your strongest player can beat their strongest one, is there a better place for him?',
    'Sort your own players. Go through the others from the strongest down, and each time only two of yours come into question: the strongest and the weakest that are left.',
  ],
  asks: {
    views: { theirs: { type: 'row', label: 'their line-up' }, lineup: { type: 'row', label: 'my line-up' } },
    *steps({ theirs }) {
      const draw = (say, cells, tone = {}, other = {}) => ({ say, theirs: { cells: theirs, tone: other }, lineup: { cells, tone } })
      yield draw('Five duels. Their line-up is fixed. My players are 2, 4, 5, 1 and 8, and I may choose the order.', [2, 4, 5, 1, 8], {}, {})
      yield draw('Just as they come, two duels are won: 5 against 3 and 8 against 6. The 4 against the 4 is only a draw.', [2, 4, 5, 1, 8], { good: [2, 4], bad: [0, 1, 3] })
      yield draw('Strongest against strongest looks fair, but wins nothing: 8 against 9, 5 against 7, 4 against 6, 2 against 4, 1 against 3.', [8, 2, 1, 5, 4], { bad: [0, 1, 2, 3, 4] })
      yield draw('Nobody beats the 9. Whoever plays there loses, so let it be the 1. Losing narrowly is worth no more than losing clearly.', [1, '', '', '', ''], { bad: [0] }, { now: [0] })
      yield draw('Then the others are free for duels that can be won. Three wins are possible here, and no order gives four.', [1, 5, 4, 8, 2], { good: [1, 2, 3], bad: [0, 4] })
    },
  },
  cases: [
    { name: 'One duel, won', in: { mine: [5], theirs: [4] } },
    { name: 'One duel, a draw', in: { mine: [4], theirs: [4] } },
    { name: 'No chance', in: { mine: [1, 2, 3], theirs: [7, 8, 9] } },
    { name: 'All can be won', in: { mine: [9, 7, 8], theirs: [3, 6, 5] } },
    { name: 'All equally strong', in: { mine: [5, 5, 5], theirs: [5, 5, 5] } },
    { name: 'One strong player', in: { mine: [1, 9, 1, 1], theirs: [2, 3, 8, 4] } },
    { name: 'Two strong ones on the other side', in: { mine: [6, 3, 5, 4], theirs: [2, 9, 3, 9] } },
    { name: 'Many equal numbers', in: { mine: [3, 3, 4, 4, 2], theirs: [3, 4, 3, 2, 3] } },
    { name: 'The largest and the smallest strength', in: { mine: [100000, 1], theirs: [99999, 100000] } },
  ],
  same(got, want, { mine, theirs }) {
    return Array.isArray(got) && got.length === mine.length && upwards(got).join() === upwards(mine).join() && winsOf(got, theirs).length === mostWins(mine, theirs)
  },
  large: [1000, 10000],
  random(r, n = r.int(3, 6)) {
    const high = n > 6 ? 100000 : 9
    return { mine: r.ints(n, 1, high), theirs: r.ints(n, 1, high) }
  },
  worst: (n) => ({ mine: Array.from({ length: n }, (_, i) => 1 + ((i * 7919) % n)), theirs: Array.from({ length: n }, (_, i) => 1 + ((i * 104729) % n)) }),

  approaches: [
    {
      id: 'just-strong-enough',
      name: 'Send the weakest one who still wins',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each duel the players who are left are gone through from the weakest up, until one is strong enough.',
      idea: [
        'Take the duels one after another, in any order. Send the **weakest** of your players who still wins this duel. A stronger one would win it too, but may be needed elsewhere.',
        'If nobody can win it, the duel is lost whoever plays. Then send the weakest one of all.',
      ],
      right: [
        'Take any best line-up and look at one duel. Say that S is the weakest who wins it, but somebody else plays there. Swap the two. Now this duel is won. If the other one had won it as well, he is at least as strong as S and does no worse in the place of S. If he had not, one win is gained here and at most one is lost there.',
        'If the duel cannot be won, swap in the weakest player. This duel is lost either way, and the other one gets a stronger player than before. So each step fits to a best line-up.',
      ],
      use: 'When the other side announces its players one at a time, and you have to answer at once.',
      views: { theirs: { type: 'row', label: 'their line-up' }, lineup: { type: 'row', label: 'my line-up' }, left: { type: 'row', label: 'my players who are left, sorted', index: false } },
      *steps({ mine, theirs }) {
        const left = [...mine].sort((a, b) => a - b), lineup = theirs.map(() => ''), won = [], lost = []
        const draw = (at, say, d, tone = {}) => ({ at, say, vars: { wins: won.length }, theirs: { cells: theirs, tone: { now: d === null ? [] : [d] } }, lineup: { cells: [...lineup], tone: { good: [...won], bad: [...lost] } }, left: { cells: [...left], tone } })
        yield draw('sort', 'Looked for is a line-up with as many wins as possible. Sort my own players, the weakest first.', null)
        for (const [d, x] of theirs.entries()) {
          let i = 0
          while (i < left.length && left[i] <= x) i++
          const can = i < left.length, p = can ? i : 0, m = left[p]
          yield draw(!can ? ['find', 'give'] : 'find', can ? `Duel ${d} is against ${x}. ${i ? `${left.slice(0, i).join(', ')} would not win. ` : ''}The weakest one who wins is ${m}.` : `Duel ${d} is against ${x}. Nobody who is left can beat that, so it is lost anyway. Give it to the weakest one, ${m}.`, d, can ? { good: [p], bad: left.map((_, k) => k).filter((k) => k < i) } : { now: [0], bad: left.map((_, k) => k).filter((k) => k) })
          left.splice(p, 1); lineup[d] = m;
          (can ? won : lost).push(d)
          yield draw('send', can ? `${m} plays against ${x} and wins. ${!left.length ? 'That was the last duel.' : left.some((v) => v > m) ? 'Everybody stronger is still there for other duels.' : 'Nobody weaker would have won here.'}` : `${m} plays against ${x}. No win, but ${left.length ? 'no strong player is used up' : 'nothing is lost by it'}.`, d)
        }
        yield draw('end', `The line-up is complete: ${lineup.join(', ')}. It wins ${won.length} of ${some(theirs.length)}.`, null)
        return lineup
      },
      code: {
        python: `
def best_lineup(mine, theirs):
    left = sorted(mine)                                      #@ sort
    lineup = []
    for x in theirs:
        i = 0
        while i < len(left) and left[i] <= x:                #@ find
            i += 1
        if i == len(left):                                   #@ find
            i = 0                                            #@ give
        lineup.append(left.pop(i))                           #@ send
    return lineup                                            #@ end
`,
        js: `
function bestLineup(mine, theirs) {
  const left = [...mine].sort((a, b) => a - b);              //@ sort
  const lineup = [];
  for (const x of theirs) {
    let i = 0;
    while (i < left.length && left[i] <= x) i++;             //@ find
    if (i === left.length) i = 0;                            //@ find give
    lineup.push(left.splice(i, 1)[0]);                       //@ send
  }
  return lineup;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestLineup(int[] mine, int[] theirs) {
    List<Integer> left = new ArrayList<>();
    for (int m : mine) left.add(m);
    Collections.sort(left);                                  //@ sort
    int[] lineup = new int[theirs.length];
    for (int d = 0; d < theirs.length; d++) {
      int i = 0;
      while (i < left.size() && left.get(i) <= theirs[d]) i++;           //@ find
      if (i == left.size()) i = 0;                           //@ find give
      lineup[d] = left.remove(i);                            //@ send
    }
    return lineup;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> bestLineup(const vector<int>& mine, const vector<int>& theirs) {
  vector<int> left = mine, lineup;
  sort(left.begin(), left.end());                            //@ sort
  for (int x : theirs) {
    size_t i = 0;
    while (i < left.size() && left[i] <= x) i++;             //@ find
    if (i == left.size()) i = 0;                             //@ find give
    lineup.push_back(left[i]);                               //@ send
    left.erase(left.begin() + i);                            //@ send
  }
  return lineup;                                             //@ end
}
`,
      },
    },
    {
      id: 'strongest-or-weakest',
      name: 'Their strongest first: my best or my weakest',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Both teams are sorted. After that each duel takes one comparison, and one of two pointers moves on.',
      idea: [
        'Go through the other team from the strongest player down. Then nobody has to be searched for: only your strongest one who is left has to be asked.',
        'If he wins, send him. If he does not, nobody does, and the duel is lost. Then send your **weakest** one and keep the strongest for the next opponent, who is weaker or just as strong.',
      ],
      right: [
        'If your strongest one cannot win, the duel is lost in every line-up. The weakest one is the smallest price for it.',
        'If he can win, let him. In a best line-up in which he plays elsewhere, swap him with the one who plays here. This duel is won now. In the other one the opponent is no stronger than here. So if the other player had won here, he wins there as well, and if not, one win is gained for at most one lost.',
      ],
      use: 'The usual way, when the whole line-up of the other side is known. It is the plan of a famous story of three horse races, in which the slowest horse is sent against the fastest one.',
      views: { theirs: { type: 'row', label: 'their line-up' }, lineup: { type: 'row', label: 'my line-up' }, mine: { type: 'row', label: 'my players, sorted' } },
      *steps({ mine, theirs }) {
        const own = [...mine].sort((a, b) => a - b), order = all(theirs).sort((a, b) => theirs[b] - theirs[a]), lineup = theirs.map(() => ''), won = [], lost = []
        let weak = 0, strong = own.length - 1
        const draw = (at, say, d, tone = {}) => ({ at, say, vars: { wins: won.length }, theirs: { cells: theirs, tone: { now: d === null ? [] : [d], kept: [...won, ...lost].filter((k) => k !== d) } }, lineup: { cells: [...lineup], tone: { good: [...won], bad: [...lost] } }, mine: { cells: own, tone: { gone: all(own).filter((k) => (k < weak || k > strong) && !Object.values(tone).flat().includes(k)), ...tone }, at: weak <= strong ? { weak, strong } : {} } })
        yield draw('sort', `Looked for is a line-up with as many wins as possible. Sort my players. Their strongest one, ${theirs[order[0]]}, comes first.`, null)
        for (const d of order) {
          const x = theirs[d], best = own[strong], low = own[weak]
          if (best > x) {
            lineup[d] = best; won.push(d); strong--
            yield draw(['ask', 'win'], `Duel ${d} is against ${x}. My strongest one is ${best} and wins. ${weak <= strong ? 'All who come later are no stronger, so it is right to use him now.' : 'Nobody is left now.'}`, d, { good: [strong + 1] })
          } else {
            lineup[d] = low; lost.push(d); weak++
            yield draw(['ask', 'lose'], `Duel ${d} is against ${x}. ${best === low ? `Only ${best} is left, and ${best === x ? 'that is a draw' : 'that is not enough'}.` : `My strongest one, ${best}, ${best === x ? 'would only get a draw' : 'does not win'}, so nobody does. Send the weakest one, ${low}, and save the ${best}.`}`, d, { bad: [weak - 1], ...(best === low ? {} : { pair: [strong] }) })
          }
        }
        yield draw('end', `The line-up is complete: ${lineup.join(', ')}. It wins ${won.length} of ${some(theirs.length)}.`, null)
        return lineup
      },
      code: {
        python: `
def best_lineup(mine, theirs):
    mine = sorted(mine)                                      #@ sort
    order = sorted(range(len(theirs)), key=lambda d: -theirs[d])         #@ sort
    lineup = [0] * len(theirs)
    weak, strong = 0, len(mine) - 1
    for d in order:
        if mine[strong] > theirs[d]:                         #@ ask
            lineup[d] = mine[strong]                         #@ win
            strong -= 1                                      #@ win
        else:
            lineup[d] = mine[weak]                           #@ lose
            weak += 1                                        #@ lose
    return lineup                                            #@ end
`,
        js: `
function bestLineup(mine, theirs) {
  const own = [...mine].sort((a, b) => a - b);               //@ sort
  const order = theirs.map((_, d) => d).sort((a, b) => theirs[b] - theirs[a]);       //@ sort
  const lineup = new Array(theirs.length);
  let weak = 0, strong = own.length - 1;
  for (const d of order) {
    if (own[strong] > theirs[d]) {                           //@ ask
      lineup[d] = own[strong];                               //@ win
      strong--;                                              //@ win
    } else {
      lineup[d] = own[weak];                                 //@ lose
      weak++;                                                //@ lose
    }
  }
  return lineup;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestLineup(int[] mine, int[] theirs) {
    int n = theirs.length;
    int[] own = mine.clone();
    Arrays.sort(own);                                        //@ sort
    Integer[] order = new Integer[n];
    for (int d = 0; d < n; d++) order[d] = d;
    Arrays.sort(order, (a, b) -> theirs[b] - theirs[a]);     //@ sort
    int[] lineup = new int[n];
    int weak = 0, strong = n - 1;
    for (int d : order) {
      if (own[strong] > theirs[d]) {                         //@ ask
        lineup[d] = own[strong];                             //@ win
        strong--;                                            //@ win
      } else {
        lineup[d] = own[weak];                               //@ lose
        weak++;                                              //@ lose
      }
    }
    return lineup;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> bestLineup(vector<int> mine, const vector<int>& theirs) {
  int n = theirs.size(), weak = 0, strong = n - 1;
  sort(mine.begin(), mine.end());                            //@ sort
  vector<int> order(n), lineup(n);
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(),
       [&](int a, int b) { return theirs[a] > theirs[b]; });             //@ sort
  for (int d : order) {
    if (mine[strong] > theirs[d]) {                          //@ ask
      lineup[d] = mine[strong];                              //@ win
      strong--;                                              //@ win
    } else {
      lineup[d] = mine[weak];                                //@ lose
      weak++;                                                //@ lose
    }
  }
  return lineup;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Sets the strongest against the strongest',
      js: `
function bestLineup(mine, theirs) {
  const own = [...mine].sort((a, b) => b - a), lineup = [];
  const order = theirs.map((_, d) => d).sort((a, b) => theirs[b] - theirs[a]);
  order.forEach((d, k) => { lineup[d] = own[k]; });
  return lineup;
}
`,
    },
    {
      name: 'Sends the strongest one to every duel that he wins, in the given order',
      js: `
function bestLineup(mine, theirs) {
  const own = [...mine].sort((a, b) => a - b);
  return theirs.map((x) => (own.at(-1) > x ? own.pop() : own.shift()));
}
`,
    },
    {
      name: 'Takes a draw for a win',
      js: `
function bestLineup(mine, theirs) {
  const own = [...mine].sort((a, b) => a - b), lineup = [];
  const order = theirs.map((_, d) => d).sort((a, b) => theirs[b] - theirs[a]);
  for (const d of order) lineup[d] = own.at(-1) >= theirs[d] ? own.pop() : own.shift();
  return lineup;
}
`,
    },
    {
      name: 'Loses the hopeless duels with the strongest one',
      js: `
function bestLineup(mine, theirs) {
  const own = [...mine].sort((a, b) => a - b);
  return theirs.map((x) => {
    const k = own.findIndex((y) => y > x);
    return k < 0 ? own.pop() : own.splice(k, 1)[0];
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Setting the strongest against the strongest', text: 'If the other team is a little stronger everywhere, this loses every duel. Giving up one duel on purpose moves all others one place, and each of them may turn into a win.', wrong: 'Sets the strongest against the strongest', shows: { mine: [2, 4, 5, 1, 8], theirs: [9, 4, 3, 7, 6] } },
    { title: 'Using the strongest one too early', text: 'In the given order the 8 already goes to the duel against the 4, where the 5 would have been enough. Either send the weakest one who wins, or begin with their strongest player.', wrong: 'Sends the strongest one to every duel that he wins, in the given order', shows: { mine: [2, 4, 5, 1, 8], theirs: [9, 4, 3, 7, 6] } },
    { title: 'Counting a draw', text: 'With `>=` in place of `>` your 7 goes against their 7 and brings nothing. He could have beaten the 5.', wrong: 'Takes a draw for a win', shows: { mine: [3, 5, 7], theirs: [5, 7, 3] } },
  ],
  questions: [
    { q: 'Why is it right to give a duel away?', a: 'Only if your strongest player cannot win it. Then nobody can, and the only thing left to decide is whom it costs. The weakest one would hardly win anywhere else, so he is the smallest loss.' },
    { q: 'Can I begin with their weakest player too?', a: 'Yes. If your weakest one beats their weakest one, let them play. If not, he beats nobody, so send him against their strongest one. It gives as many wins by the same kind of swap.' },
    { q: 'What if a draw is worth half a point?', a: 'Then the choice between a draw now and a win later is no longer clear, and with a draw the short rule breaks. It can be solved with a table: after each duel only the number of weak players sent so far matters.' },
    { q: 'What if their line-up is not known?', a: 'Then no order is best for certain. If all their line-ups are equally likely, every order of yours wins the same number of duels on average.' },
    { q: 'How is this related to matching sizes to wishes?', a: 'There a piece has to be large enough, and what does not fit stays over. Here everybody has to play, so the question is also where the ones without a chance do the least harm.' },
  ],
  related: ['match-sizes-to-wishes', 'two-per-boat', 'pair-sum-in-a-sorted-list', 'shortest-total-waiting-time'],
}
