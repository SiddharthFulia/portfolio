const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sumOf = (list) => list.reduce((a, b) => a + b, 0)
const coinsOf = (n) => `${n} ${n === 1 ? 'coin' : 'coins'}`
const minutesOf = (n) => `${n} ${n === 1 ? 'minute' : 'minutes'}`
const noisy = (drill) => range(0, drill.length).filter((i) => drill[i])
const quiet = (drill) => range(0, drill.length).filter((i) => !drill[i])
const plus = (list) => (list.length > 6 ? 'together' : list.join(' + '))

export default {
  rank: 4012,
  title: 'Best k minutes to save',
  also: ['maximum gain with k protected minutes in a row', 'fixed window over the lost part', 'sliding window on marked entries'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'sliding-window': 'fixed-size', arrays: 'best-subarray' },
  tags: ['sliding window', 'prefix sums'],
  topics: ['arrays'],
  about: 'Some minutes bring nothing because of noise. Choose k minutes in a row to save so that the total is largest.',

  task: [
    'A street musician plays his violin. In minute `i` the people who pass would give him `coins[i]` coins. But in some minutes a drill is running at a building site next door. There `drill[i]` is 1, nobody hears him, and the coins of this minute are lost. In all other minutes `drill[i]` is 0.',
    'A friend lends him a loudspeaker. It is louder than the drill, but it lasts only once, for `k` minutes in a row.',
    'Return the most coins he can have at the end.',
  ],
  call: {
    name: 'mostInTheHat',
    takes: {
      coins: { type: 'int[]', label: 'Coins in each minute', min: 0, max: 1000, least: 1, upTo: 300000, most: 9 },
      drill: { type: 'int[]', label: 'Drill running, 1 or 0', min: 0, max: 1, least: 1, upTo: 300000, most: 9 },
      k: { type: 'int', label: 'Minutes with loudspeaker k', min: 1, max: 300000, most: 12 },
    },
    gives: 'int',
    valid: ({ coins, drill }) => (coins.length !== drill.length ? `Coins and drill need the same number of minutes. Now they have ${coins.length} and ${drill.length}.` : undefined),
  },
  examples: [
    { in: { coins: [7, 9, 6, 7, 7, 2, 3], drill: [1, 0, 0, 0, 1, 1, 1], k: 3 }, out: 34, why: 'The quiet minutes bring 9 + 6 + 7 = 22 anyway. The loudspeaker is best in the last three minutes and saves 7 + 2 + 3 = 12 more.' },
    { in: { coins: [5, 8, 1], drill: [0, 0, 0], k: 1 }, out: 14, why: 'The drill never runs, so nothing is lost and nothing can be saved.' },
    { in: { coins: [4, 6], drill: [1, 1], k: 5 }, out: 10, why: 'The loudspeaker lasts longer than he plays. Everything is saved.' },
  ],
  limits: [
    { is: '1 to 300,000 minutes, both lists equally long', so: 'With k = 150,000 there are 150,001 places for the loudspeaker. Adding up each one from its start takes 22.5 billion steps.', met: ({ coins, k }) => coins.length === 300000 && k === 150000 },
    { is: 'Each minute from 0 to 1,000 coins', so: 'The total is 300,000,000 at most. 32 bits are enough.' },
    { is: 'k from 1 to 300,000', so: 'k can be larger than the number of minutes.' },
  ],
  hints: [
    'Some coins are his whatever he does with the loudspeaker. Which ones?',
    'Write down for each minute what the loudspeaker would save there. In a quiet minute that is nothing. What do you look for in this new list?',
  ],
  asks: {
    views: { coins: { type: 'row', label: 'coins' }, drill: { type: 'row', label: 'drill running' } },
    *steps({ coins, drill }) {
      const draw = (say, tone = {}, span = {}) => ({ say, coins: { cells: coins, tone, span }, drill: { cells: drill, tone: { bad: noisy(drill) } } })
      yield draw('Seven minutes. The drill runs in four of them, and there the coins are lost.', { bad: noisy(drill) })
      yield draw('The three quiet minutes bring 9 + 6 + 7 = 22. They are safe without any help.', { good: quiet(drill), bad: noisy(drill) })
      yield draw('The loudspeaker lasts three minutes. At the very beginning it saves only 7, because the 9 and the 6 are safe already.', { now: [0], good: [1, 2, 3], bad: [4, 5, 6] }, { loudspeaker: [0, 2] })
      yield draw('At the very end it saves 7 + 2 + 3 = 12. No other place saves more.', { good: range(1, 7), bad: [0] }, { loudspeaker: [4, 6] })
      yield draw('Only the first minute is lost. Return 22 + 12 = 34.', { good: range(1, 7), gone: [0] })
    },
  },
  hidden: [
    { name: 'One loud minute', in: { coins: [9], drill: [1], k: 1 }, breaks: 'A loop that needs a second place for the loudspeaker. There is one, and it saves everything.', catches: ['Leaves out the last place'] },
    { name: 'Never a drill', in: { coins: [3, 1, 4, 2], drill: [0, 0, 0, 0], k: 2 }, breaks: 'Adding the best window on top although nothing was lost. The quiet minutes are counted twice then.', catches: ['Counts quiet minutes twice', 'Counts only the window'] },
    { name: 'A drill all the time', in: { coins: [2, 6, 5, 1, 4], drill: [1, 1, 1, 1, 1], k: 2 }, breaks: 'Beginning the total with the coins of a quiet minute. There is none here, and all 11 coins come from the loudspeaker.' },
    { name: 'Rich minutes that are safe', in: { coins: [9, 8, 2, 3, 1], drill: [0, 0, 1, 1, 0], k: 2 }, breaks: 'Putting the loudspeaker where most coins are. 9 and 8 are safe anyway, and 2 + 3 stay lost.', catches: ['Goes where most coins fall'] },
    { name: 'The best ones are far apart', in: { coins: [8, 1, 1, 1, 8], drill: [1, 1, 1, 1, 1], k: 2 }, breaks: 'Switching the loudspeaker on twice. It saves only minutes in a row, so 8 + 1 is the most.', catches: ['Saves the k best minutes'] },
    { name: 'The largest loss stands alone', in: { coins: [6, 2, 0, 5, 4], drill: [1, 0, 1, 1, 1], k: 2 }, breaks: 'Starting at the largest lost minute. 5 and 4 together are more than the 6.', catches: ['Starts at the largest loss'] },
    { name: 'The end counts', in: { coins: [1, 1, 1, 7], drill: [1, 0, 1, 1], k: 2 }, breaks: 'Ending one place too early. The best two minutes are the last two.', catches: ['Leaves out the last place'] },
    { name: 'Longer than he plays', in: { coins: [5, 3, 6], drill: [1, 0, 1], k: 9 }, breaks: 'Waiting until the window is full. It never is, and still the loudspeaker saves every minute.', catches: ['Waits for a full window'] },
    { name: 'Nobody gives anything', in: { coins: [0, 0, 0], drill: [1, 0, 1], k: 1 }, breaks: 'Beginning with a best value that is too large, or dividing by the total. The answer is 0.' },
    { name: 'Largest size, by chance', size: 300000, make: 'random', breaks: 'Adding up 150,000 minutes again for each of the 150,001 places.', catches: ['each-place-anew'] },
    { name: 'Largest size, the drill never stops', size: 300000, make: (r, n) => ({ coins: Array(n).fill(1000), drill: Array(n).fill(1), k: n >> 1 }), want: ({ k }) => 1000 * k, breaks: 'Beginning each place from nothing, although all of them save the same.', catches: ['each-place-anew'] },
    { name: 'Largest size, it lasts all day', size: 300000, make: (r, n) => ({ coins: r.ints(n, 0, 1000), drill: r.list(n, () => r.int(0, 1)), k: 300000 }), want: ({ coins }) => sumOf(coins), breaks: 'Leaving out the only place there is. Everything is saved here.', catches: ['Leaves out the last place'] },
  ],
  random: (r, n = r.int(1, 9)) => (n > 10 ? { coins: r.ints(n, 0, 1000), drill: r.list(n, () => r.int(0, 1)), k: n >> 1 } : { coins: r.ints(n, 0, r.pick([3, 9])), drill: r.list(n, () => (r.chance(0.6) ? 1 : 0)), k: r.int(1, n + 1) }),
  worst: (n) => ({ coins: range(0, n).map((i) => (i * 7919) % 1001), drill: range(0, n).map((i) => (i % 3 ? 1 : 0)), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'each-place-anew',
      name: 'Try every place for the loudspeaker',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'There are n − k + 1 places, and each one looks at k minutes. Seven minutes and k = 3 make 15 looks, 300,000 minutes and k = 150,000 make 22.5 billion.',
      idea: [
        'First add up the quiet minutes. These coins are safe, wherever the loudspeaker goes.',
        'Then switch it on at each minute where it can run for `k` minutes, and add up what it saves: the coins of the minutes with the drill, and only those. Keep the largest sum and add it to the safe coins.',
      ],
      right: 'Each minute is either quiet or loud. The quiet ones are added once at the start, the loud ones only while the loudspeaker runs. So no coin is counted twice. All places are tried, among them the best one. If `k` is longer than the whole time, one place is left, and it covers everything.',
      use: 'When the loudspeaker lasts only a few minutes. With k = 3 this is as good as any other way.',
      views: { coins: { type: 'row', label: 'coins' } },
      *steps({ coins, drill, k }) {
        const n = coins.length, long = Math.min(k, n), quietOnes = quiet(drill), safe = sumOf(quietOnes.map((i) => coins[i]))
        let best = 0
        yield { at: 'safe', say: quietOnes.length ? `The quiet minutes bring ${quietOnes.length > 1 ? `${plus(quietOnes.map((i) => coins[i]))}${quietOnes.length > 6 ? ' ' : ' = '}${safe}` : coinsOf(safe)}. That is safe.` : 'The drill runs all the time. Nothing is safe.', vars: { k: long, safe, best }, coins: { cells: coins, tone: { good: quietOnes, bad: noisy(drill) } } }
        for (let first = 0; first + long <= n; first++) {
          const loud = range(first, first + long).filter((i) => drill[i]), saved = sumOf(loud.map((i) => coins[i])), better = saved > best
          best = Math.max(best, saved)
          yield { at: ['save', 'best'], say: `On in minute ${first}: ${loud.length ? `it saves ${loud.length > 1 && loud.length < 7 ? `${plus(loud.map((i) => coins[i]))} = ${saved}` : coinsOf(saved)}` : 'the drill is silent, nothing to save'}.${better && first ? ' The best so far.' : ''}`, vars: { k: long, safe, best }, coins: { cells: coins, span: { loudspeaker: [first, first + long - 1] }, tone: { [better ? 'good' : 'pair']: loud, bad: noisy(drill).filter((i) => i < first || i >= first + long) } } }
        }
        yield { at: 'end', say: `${safe} safe and ${best} saved: ${coinsOf(safe + best)}.`, vars: { k: long, safe, best }, coins: { cells: coins } }
        return safe + best
      },
      code: {
        python: `
def most_in_the_hat(coins, drill, k):
    n = len(coins)                               #@ safe
    k = min(k, n)                                #@ safe
    safe = sum(coins[i] for i in range(n) if drill[i] == 0)   #@ safe
    best = 0                                     #@ safe
    for first in range(n - k + 1):
        saved = 0                                #@ save
        for i in range(first, first + k):        #@ save
            if drill[i] == 1:                    #@ save
                saved += coins[i]                #@ save
        best = max(best, saved)                  #@ best
    return safe + best                           #@ end
`,
        js: `
function mostInTheHat(coins, drill, k) {
  const n = coins.length;                            //@ safe
  k = Math.min(k, n);                                //@ safe
  let safe = 0, best = 0;                            //@ safe
  for (let i = 0; i < n; i++) {                      //@ safe
    if (drill[i] === 0) safe += coins[i];            //@ safe
  }
  for (let first = 0; first + k <= n; first++) {
    let saved = 0;                                   //@ save
    for (let i = first; i < first + k; i++) {        //@ save
      if (drill[i] === 1) saved += coins[i];         //@ save
    }
    best = Math.max(best, saved);                    //@ best
  }
  return safe + best;                                //@ end
}
`,
        java: `
class Solution {
  static int mostInTheHat(int[] coins, int[] drill, int k) {
    int n = coins.length;                            //@ safe
    k = Math.min(k, n);                              //@ safe
    int safe = 0, best = 0;                          //@ safe
    for (int i = 0; i < n; i++) {                    //@ safe
      if (drill[i] == 0) safe += coins[i];           //@ safe
    }
    for (int first = 0; first + k <= n; first++) {
      int saved = 0;                                 //@ save
      for (int i = first; i < first + k; i++) {      //@ save
        if (drill[i] == 1) saved += coins[i];        //@ save
      }
      best = Math.max(best, saved);                  //@ best
    }
    return safe + best;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostInTheHat(const vector<int>& coins, const vector<int>& drill, int k) {
  int n = coins.size();                              //@ safe
  k = min(k, n);                                     //@ safe
  int safe = 0, best = 0;                            //@ safe
  for (int i = 0; i < n; i++) {                      //@ safe
    if (drill[i] == 0) safe += coins[i];             //@ safe
  }
  for (int first = 0; first + k <= n; first++) {
    int saved = 0;                                   //@ save
    for (int i = first; i < first + k; i++) {        //@ save
      if (drill[i] == 1) saved += coins[i];          //@ save
    }
    best = max(best, saved);                         //@ best
  }
  return safe + best;                                //@ end
}
`,
      },
    },
    {
      id: 'safe-and-saved',
      name: 'Keep what is saved while the window moves',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each minute is looked at when it comes into the window and once more when it leaves. That is at most 600,000 looks for the longest list, whatever k is.',
      idea: [
        'Two windows side by side have nearly all minutes in common. So do not add up again: when the window moves on by one minute, add what the new minute saves and take off what the old one saved.',
        'A quiet minute goes straight to the safe coins and never into the window sum. That way both numbers come out of one walk.',
      ],
      right: 'After minute `i` the sum `saved` holds exactly the loud minutes among the last `k`: each one was added when it came and taken off `k` minutes later. At the beginning the window is shorter than `k`. That does no harm, because a loudspeaker that runs longer saves at least as much. It also covers the case that `k` is longer than the list.',
      use: 'Always. Three numbers are enough, and the minutes can even arrive one after the other if the last k are kept.',
      views: { coins: { type: 'row', label: 'coins' } },
      *steps({ coins, drill, k }) {
        let safe = 0, saved = 0, best = 0
        const draw = (i, tone) => ({ vars: { k, safe, saved, best }, coins: { cells: coins, span: { loudspeaker: [Math.max(0, i - k + 1), i] }, tone: { gone: range(0, i - k + 1), ...tone } } })
        yield { at: 'begin', say: 'Nothing is safe yet, and nothing is saved.', vars: { k, safe, saved, best }, coins: { cells: coins, tone: { bad: noisy(drill) } } }
        for (let i = 0; i < coins.length; i++) {
          const says = [], at = []
          if (drill[i]) { saved += coins[i]; at.push('loud'); says.push(`Drill: ${coins[i]} can be saved.`) } else { safe += coins[i]; at.push('quiet'); says.push(`Quiet: ${coins[i]} ${coins[i] === 1 ? 'is' : 'are'} safe.`) }
          if (i >= k && drill[i - k]) { saved -= coins[i - k]; at.push('leave'); says.push(`The ${coins[i - k]} from minute ${i - k} leaves the window.`) } else if (i >= k) says.push(`The quiet minute ${i - k} leaves, which changes nothing.`)
          const better = saved > best
          best = Math.max(best, saved)
          at.push('best')
          if (better) says.push(`${saved} saved, the best so far.`)
          yield { at, say: says.join(' '), ...draw(i, { [drill[i] ? 'now' : 'good']: [i], pair: range(Math.max(0, i - k + 1), i).filter((j) => drill[j]), ...(i >= k && drill[i - k] ? { bad: [i - k], gone: range(0, i - k) } : {}) }) }
        }
        yield { at: 'end', say: `After ${minutesOf(coins.length)}: ${safe} safe, ${best} saved at best. That is ${coinsOf(safe + best)}.`, vars: { k, safe, saved, best }, coins: { cells: coins } }
        return safe + best
      },
      code: {
        python: `
def most_in_the_hat(coins, drill, k):
    safe = saved = best = 0                      #@ begin
    for i, coin in enumerate(coins):
        if drill[i] == 1:
            saved += coin                        #@ loud
        else:
            safe += coin                         #@ quiet
        if i >= k and drill[i - k] == 1:
            saved -= coins[i - k]                #@ leave
        best = max(best, saved)                  #@ best
    return safe + best                           #@ end
`,
        js: `
function mostInTheHat(coins, drill, k) {
  let safe = 0, saved = 0, best = 0;                 //@ begin
  for (let i = 0; i < coins.length; i++) {
    if (drill[i] === 1) saved += coins[i];           //@ loud
    else safe += coins[i];                           //@ quiet
    if (i >= k && drill[i - k] === 1) saved -= coins[i - k];  //@ leave
    best = Math.max(best, saved);                    //@ best
  }
  return safe + best;                                //@ end
}
`,
        java: `
class Solution {
  static int mostInTheHat(int[] coins, int[] drill, int k) {
    int safe = 0, saved = 0, best = 0;               //@ begin
    for (int i = 0; i < coins.length; i++) {
      if (drill[i] == 1) saved += coins[i];          //@ loud
      else safe += coins[i];                         //@ quiet
      if (i >= k && drill[i - k] == 1) saved -= coins[i - k];  //@ leave
      best = Math.max(best, saved);                  //@ best
    }
    return safe + best;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostInTheHat(const vector<int>& coins, const vector<int>& drill, int k) {
  int safe = 0, saved = 0, best = 0, n = coins.size();   //@ begin
  for (int i = 0; i < n; i++) {
    if (drill[i] == 1) saved += coins[i];            //@ loud
    else safe += coins[i];                           //@ quiet
    if (i >= k && drill[i - k] == 1) saved -= coins[i - k];  //@ leave
    best = max(best, saved);                         //@ best
  }
  return safe + best;                                //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts quiet minutes twice',
      js: `
function mostInTheHat(coins, drill, k) {
  let safe = 0, inside = 0, best = 0;
  for (let i = 0; i < coins.length; i++) {
    if (drill[i] === 0) safe += coins[i];
    inside += coins[i];
    if (i >= k) inside -= coins[i - k];
    best = Math.max(best, inside);
  }
  return safe + best;
}
`,
    },
    {
      name: 'Counts only the window',
      js: `
function mostInTheHat(coins, drill, k) {
  let inside = 0, best = 0;
  for (let i = 0; i < coins.length; i++) {
    inside += coins[i];
    if (i >= k) inside -= coins[i - k];
    best = Math.max(best, inside);
  }
  return best;
}
`,
    },
    {
      name: 'Goes where most coins fall',
      js: `
function mostInTheHat(coins, drill, k) {
  let safe = 0, inside = 0, saved = 0, most = -1, best = 0;
  for (let i = 0; i < coins.length; i++) {
    if (drill[i] === 0) safe += coins[i];
    else saved += coins[i];
    inside += coins[i];
    if (i >= k) {
      inside -= coins[i - k];
      if (drill[i - k] === 1) saved -= coins[i - k];
    }
    if (inside > most) {
      most = inside;
      best = saved;
    }
  }
  return safe + best;
}
`,
    },
    {
      name: 'Saves the k best minutes',
      js: `
function mostInTheHat(coins, drill, k) {
  const safe = coins.reduce((sum, coin, i) => sum + (drill[i] ? 0 : coin), 0);
  const lost = coins.filter((coin, i) => drill[i]).sort((a, b) => b - a);
  return safe + lost.slice(0, k).reduce((sum, coin) => sum + coin, 0);
}
`,
    },
    {
      name: 'Starts at the largest loss',
      js: `
function mostInTheHat(coins, drill, k) {
  let safe = 0, start = -1, saved = 0;
  for (let i = 0; i < coins.length; i++) {
    if (drill[i] === 0) safe += coins[i];
    else if (start < 0 || coins[i] > coins[start]) start = i;
  }
  if (start < 0) return safe;
  for (let i = start; i < coins.length && i < start + k; i++) {
    if (drill[i] === 1) saved += coins[i];
  }
  return safe + saved;
}
`,
    },
    {
      name: 'Leaves out the last place',
      js: `
function mostInTheHat(coins, drill, k) {
  let safe = 0, saved = 0, best = 0;
  for (let i = 0; i < coins.length; i++) {
    if (drill[i] === 0) safe += coins[i];
    if (i >= k) best = Math.max(best, saved);
    if (drill[i] === 1) saved += coins[i];
    if (i >= k && drill[i - k] === 1) saved -= coins[i - k];
  }
  return safe + best;
}
`,
    },
    {
      name: 'Waits for a full window',
      js: `
function mostInTheHat(coins, drill, k) {
  let safe = 0, saved = 0, best = 0;
  for (let i = 0; i < coins.length; i++) {
    if (drill[i] === 1) saved += coins[i];
    else safe += coins[i];
    if (i >= k && drill[i - k] === 1) saved -= coins[i - k];
    if (i >= k - 1) best = Math.max(best, saved);
  }
  return safe + best;
}
`,
      why: 'It is only wrong when k is longer than the list.',
    },
  ],
  mistakes: [
    { title: 'Counting safe coins twice', text: 'The quiet minutes are in the total already. If the window adds all coins under it, those of its quiet minutes come in a second time. Only minutes with the drill may count there.', wrong: 'Counts quiet minutes twice', shows: { coins: [3, 1, 4, 2], drill: [0, 0, 0, 0], k: 2 } },
    { title: 'Looking for the richest minutes', text: 'Where most coins fall is not where most are lost. Two rich quiet minutes need no loudspeaker at all.', wrong: 'Goes where most coins fall', shows: { coins: [9, 8, 2, 3, 1], drill: [0, 0, 1, 1, 0], k: 2 } },
    { title: 'Forgetting that k can be too long', text: 'If the best value is only updated once the window is full, a loudspeaker that lasts longer than the list saves nothing. Either shorten k first, or update after every minute.', wrong: 'Waits for a full window', shows: { coins: [5, 3, 6], drill: [1, 0, 1], k: 9 } },
  ],
  questions: [
    { q: 'How do I also tell him when to switch it on?', a: 'Remember the minute in which a new best value was found. The window ends there, so it began k − 1 minutes before, or in minute 0 if that is earlier.' },
    { q: 'What if he had the loudspeaker twice?', a: 'Then two windows that do not overlap are needed. Walk from the left and keep the best window that has ended so far. For each later window add the best one from before it.' },
    { q: 'Would running totals do as well?', a: 'Yes. Add up the lost coins from the left once. What a window saves is then the difference of two of these totals. It takes a second list, but k may change from question to question.' },
  ],
  related: ['largest-sum-of-k-neighbours', 'best-k-cards-from-both-ends', 'most-vowels-in-a-window', 'how-many-windows-reach-the-average'],
}
