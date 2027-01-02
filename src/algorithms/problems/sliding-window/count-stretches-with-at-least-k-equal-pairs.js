const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pairsOf = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`
const othersOf = (n) => (n === 0 ? 'no other' : n === 1 ? 'one other' : `${n} others`)

export default {
  rank: 4019,
  title: 'Count stretches with at least k equal pairs',
  also: ['count the number of good subarrays', 'subarrays with at least k pairs of equal elements', 'pairs i < j with equal values in a window'],
  level: 'medium',
  sections: ['hashing'],
  parts: { 'sliding-window': 'count-subarrays', hashing: 'frequency-counting' },
  tags: ['sliding window', 'hash map', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'Any two places with the same value form a pair. Count the runs of neighbours that hold at least k such pairs.',

  task: [
    'Along a path lie allotment gardens, and in each of them one vegetable was grown this year. `crops` names it for each garden, as a number.',
    'Now seeds are swapped. A group of gardens that lie side by side without a gap comes together. Any two gardens of the group with the same vegetable make one swap, so three gardens with beans make three swaps.',
    'Return how many such groups make at least `k` swaps. Two groups are different when they begin or end at another garden.',
  ],
  call: {
    name: 'busyGroups',
    takes: {
      crops: { type: 'int[]', label: 'Vegetable of each garden', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 9 },
      k: { type: 'int', label: 'Swaps at least k', min: 1, max: 1000000000, most: 36 },
    },
    gives: 'long',
  },
  examples: [
    { in: { crops: [4, 4, 2, 4, 2, 3, 2, 1], k: 3 }, out: 9, why: 'The shortest groups are 4, 4, 2, 4 and 2, 4, 2, 3, 2, with three swaps each. Every group that holds one of them has enough as well. That makes nine.' },
    { in: { crops: [7, 7, 7], k: 2 }, out: 1, why: 'Two neighbours make only one swap. All three together make three, which is more than needed.' },
    { in: { crops: [5, 9, 5, 9], k: 3 }, out: 0, why: 'Even all four gardens together make only two swaps.' },
  ],
  limits: [
    { is: '1 to 200,000 gardens', so: 'There are up to 20,000,100,000 groups. Looking at each of them is too slow, and the answer needs 64 bits.' },
    { is: 'Vegetables from 1 to 1,000,000,000', so: 'Too many for a list with a place for each number. A map holds only those that occur.' },
    { is: 'k from 1 to 1,000,000,000', so: 'With 44,722 gardens of the same vegetable, even that many swaps are reached.' },
  ],
  hints: [
    'A garden joins a group. How many new swaps does that make, if you know how many gardens with the same vegetable are in it already?',
    'If a group has enough swaps, what about the same group with one garden more, on the left or on the right?',
    'Fix the last garden. The first gardens that work are then all those from the very left up to a certain one. Can this border ever go back when the last garden moves on?',
  ],
  asks: {
    views: { crops: { type: 'row', label: 'vegetable of each garden' } },
    *steps({ crops }) {
      const draw = (say, tone = {}, group) => ({ say, crops: { cells: crops, tone, span: group ? { group } : {} } })
      yield draw('Eight gardens, and each grew one vegetable. We look for groups with at least three swaps.')
      yield draw('The first two gardens both grew 4. That makes one swap, which is not enough.', { bad: [0, 1] }, [0, 1])
      yield draw('With the third 4 there are three swaps: first and second, first and third, second and third.', { good: [0, 1, 3] }, [0, 3])
      yield draw('Any longer group around it has enough too. It may end at each of the next four gardens.', { good: [0, 1, 3], pair: [4, 5, 6, 7] }, [0, 7])
      yield draw('Here the 2 occurs three times. That is enough as well, without the first two gardens.', { good: [2, 4, 6] }, [2, 6])
      yield draw('Without the first 2, one swap is left. So no group begins further to the right.', { bad: [4, 6] }, [3, 7])
      yield draw('Counted are all groups with enough swaps. There are nine of them.')
    },
  },
  hidden: [
    { name: 'One garden', in: { crops: [12], k: 1 }, breaks: 'Pairing a garden with itself. A single garden has nobody to swap with.' },
    { name: 'One vegetable everywhere', in: { crops: [6, 6, 6, 6], k: 3 }, breaks: 'Counting one swap for each further garden. Three gardens with the same vegetable make three swaps, four make six.', catches: ['Puts two and two together', 'Counts one for each copy'] },
    { name: 'More than enough', in: { crops: [3, 8, 3, 3], k: 2 }, breaks: 'Waiting for exactly two swaps. With the third 3 the number jumps from one to three.', catches: ['Counts only groups with exactly k'] },
    { name: 'A stranger in front', in: { crops: [9, 1, 1], k: 1 }, breaks: 'Counting one group for each last garden. Two groups end at the last one here, with the 9 and without it.', catches: ['Counts one group for each end'] },
    { name: 'Two of three leave', in: { crops: [8, 8, 1, 5, 5, 5], k: 3 }, breaks: 'Taking off too many swaps when a garden leaves. The first 8 has one partner, not two, for it is no partner of itself.', catches: ['Takes off one swap too many'] },
    { name: 'Everybody grew something else', in: { crops: [5, 1, 4, 2, 3, 6], k: 1 }, breaks: 'Counting vegetables or gardens instead of swaps. Nobody has a partner here.' },
    { name: 'Far too many wanted', in: { crops: [2, 2, 2, 2, 2], k: 1000000000 }, breaks: 'Going on with the left border although there are never enough swaps. Ten is the most here.' },
    { name: 'Largest size, two alike at the ends', size: 200000, make: (r, n) => { const crops = range(0, n).map((i) => i + 1); crops[n - 1] = 1; return { crops, k: 1 } }, want: () => 1, breaks: 'Beginning anew at each garden. Nothing stops the walk before the end, so that is 20 billion steps.', catches: ['each-start'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Counting again from each garden on. About 14,000 gardens are needed each time until there are enough swaps.', catches: ['each-start', 'Counts in 32 bits'] },
    { name: 'Largest size, only beans, one swap', size: 200000, make: (r, n) => ({ crops: Array(n).fill(1000000000), k: 1 }), want: ({ crops: { length: n } }) => (n * (n - 1)) / 2, breaks: 'A counter with 32 bits. Every group of two or more counts, and that makes 19,999,900,000.', catches: ['Counts in 32 bits', 'Counts one group for each end'] },
    { name: 'Largest size, only beans, many swaps', size: 200000, make: (r, n) => ({ crops: Array(n).fill(77), k: 1000000000 }), want: ({ crops: { length: n } }) => ((n - 44721) * (n - 44720)) / 2, breaks: 'Adding up the swaps again for every group. It takes 44,722 gardens before there are enough.', catches: ['each-start', 'Counts one for each copy', 'Counts only groups with exactly k'] },
  ],
  random: (r, n = r.int(1, 9)) => (n > 9 ? { crops: r.ints(n, 1, 1000), k: n >> 1 } : { crops: r.ints(n, 1, r.pick([1, 2, 3, 4])), k: r.int(1, r.pick([2, 4, 8])) }),
  worst: (n) => ({ crops: range(0, n).map((i) => i + 1), k: 1 }),

  approaches: [
    {
      id: 'each-start',
      name: 'Walk from each garden until it is enough',
      time: 'O(n²)', space: 'O(n)',
      cost: 'From each of the n gardens the walk goes to the right until there are enough swaps. If that never happens, it goes to the end: 20 billion gardens for the largest size.',
      idea: [
        'Choose the first garden and let the others join one after the other. A newcomer swaps with every garden in the group that has the same vegetable. So keep a map with the number of gardens for each vegetable, and add the number found there.',
        'As soon as there are `k` swaps, stop. Every longer group with the same beginning has them too, so count all last gardens from here to the end at once.',
      ],
      right: 'Each pair is counted once, when its right garden joins. The number of swaps can only grow while the group grows. So the last gardens that work begin at the one where the walk stopped and reach to the end of the path.',
      use: 'For a few thousand gardens, or as a check for the window.',
      views: { crops: { type: 'row', label: 'vegetable of each garden' }, many: { type: 'map', label: 'vegetable → gardens in the group' } },
      *steps({ crops, k }) {
        const n = crops.length
        let total = 0
        for (let start = 0; start < n; start++) {
          const many = new Map()
          let pairs = 0, end = start
          for (; end < n; end++) {
            pairs += many.get(crops[end]) ?? 0
            many.set(crops[end], (many.get(crops[end]) ?? 0) + 1)
            if (pairs >= k) break
          }
          const enough = end < n
          if (enough) total += n - end
          yield { at: enough ? ['walk', 'enough'] : 'walk', say: `From garden ${start}: ${enough ? `with garden ${end} there ${pairs === 1 ? 'is' : 'are'} ${pairsOf(pairs)}. ${n - end === 1 ? 'That is the last garden, so one group' : `It may also end later, so ${n - end} groups`}.` : `${pairs ? `only ${pairsOf(pairs)}` : 'no pair'} up to the end, ${k} needed.`}`, vars: { k, total }, crops: { cells: crops, span: { group: [start, enough ? end : n - 1] }, tone: enough ? { good: range(start, end + 1), pair: range(end + 1, n) } : { bad: range(start, n) } }, many: { pairs: [...many], tone: { now: enough ? [crops[end]] : [] } } }
        }
        yield { at: 'end', say: `Every garden was the first one once. Together that makes ${total}.`, vars: { k, total }, crops: { cells: crops }, many: { pairs: [] } }
        return total
      },
      code: {
        python: `
def busy_groups(crops, k):
    n, total = len(crops), 0
    for start in range(n):
        many, pairs = {}, 0                      #@ walk
        for end in range(start, n):              #@ walk
            same = many.get(crops[end], 0)       #@ walk
            pairs += same                        #@ walk
            many[crops[end]] = same + 1          #@ walk
            if pairs >= k:                       #@ walk
                total += n - end                 #@ enough
                break                            #@ enough
    return total                                 #@ end
`,
        js: `
function busyGroups(crops, k) {
  const n = crops.length;
  let total = 0;
  for (let start = 0; start < n; start++) {
    const many = new Map();                          //@ walk
    let pairs = 0;                                   //@ walk
    for (let end = start; end < n; end++) {          //@ walk
      const same = many.get(crops[end]) || 0;        //@ walk
      pairs += same;                                 //@ walk
      many.set(crops[end], same + 1);                //@ walk
      if (pairs >= k) {                              //@ walk
        total += n - end;                            //@ enough
        break;                                       //@ enough
      }
    }
  }
  return total;                                      //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static long busyGroups(int[] crops, int k) {
    int n = crops.length;
    long total = 0;
    for (int start = 0; start < n; start++) {
      Map<Integer, Integer> many = new HashMap<>();  //@ walk
      int pairs = 0;                                 //@ walk
      for (int end = start; end < n; end++) {        //@ walk
        int same = many.getOrDefault(crops[end], 0); //@ walk
        pairs += same;                               //@ walk
        many.put(crops[end], same + 1);              //@ walk
        if (pairs >= k) {                            //@ walk
          total += n - end;                          //@ enough
          break;                                     //@ enough
        }
      }
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long busyGroups(const vector<int>& crops, int k) {
  int n = crops.size();
  long long total = 0;
  for (int start = 0; start < n; start++) {
    unordered_map<int, int> many;                    //@ walk
    int pairs = 0;                                   //@ walk
    for (int end = start; end < n; end++) {          //@ walk
      int same = many[crops[end]]++;                 //@ walk
      pairs += same;                                 //@ walk
      if (pairs >= k) {                              //@ walk
        total += n - end;                            //@ enough
        break;                                       //@ enough
      }
    }
  }
  return total;                                      //@ end
}
`,
      },
    },
    {
      id: 'border-moves-right',
      name: 'A window whose left border only moves right',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each garden joins the window once and leaves it at most once, with one look into the map each time. For 200,000 gardens that is at most 400,000 looks.',
      idea: [
        'Let the last garden move from left to right. For each one, ask how many first gardens work. These lie side by side from the very left, because a longer group never has fewer swaps.',
        'Keep a window that has just **too few** swaps. When a garden joins, add the number of equal ones inside. While there are enough, let the leftmost garden go: it takes one swap along for each equal one that stays behind.',
        'Now each garden left of the window is a first garden that works. Their number is `left`, so add it to the total.',
      ],
      right: 'When the loop stops, the group from `left` on has too few swaps, and the one from `left − 1` on had enough. So exactly the first gardens 0 to `left − 1` work. For the next last garden all of these still work, since the group only gets longer. That is why the border never has to go back.',
      use: 'Whenever a stretch that has enough stays good when it grows. Then count the beginnings for each end, and not each stretch.',
      views: { crops: { type: 'row', label: 'vegetable of each garden' }, many: { type: 'map', label: 'vegetable → gardens in the window' } },
      *steps({ crops, k }) {
        const many = new Map()
        let left = 0, pairs = 0, total = 0
        const draw = (right, tone = {}) => ({ vars: { k, pairs, left, total }, crops: { cells: crops, at: { right }, span: left <= right ? { window: [left, right] } : {}, tone: { gone: range(0, left), ...tone } }, many: { pairs: [...many].filter(([, c]) => c > 0) } })
        for (let right = 0; right < crops.length; right++) {
          const crop = crops[right], same = many.get(crop) ?? 0
          pairs += same
          many.set(crop, same + 1)
          yield { at: 'join', say: `${crop} joins and finds ${othersOf(same)}. ${same ? `That makes ${pairsOf(pairs)}${pairs >= k ? ', which is enough' : ''}.` : `Still ${pairs ? pairsOf(pairs) : 'no pair'}.`}`, ...draw(right, { now: [right], pair: range(left, right).filter((i) => crops[i] === crop) }) }
          while (pairs >= k) {
            const out = crops[left], stay = many.get(out) - 1
            many.set(out, stay)
            pairs -= stay
            left++
            yield { at: 'leave', say: `Enough, so the ${out} on the left goes. ${stay === 0 ? 'It had no partner' : `It had ${pairsOf(stay)} with those that stay`}. ${pairs || 'None'} ${pairs === 1 ? 'remains' : 'remain'}${pairs >= k ? ', still enough' : ''}.`, ...draw(right, { bad: [left - 1], gone: range(0, left - 1), pair: range(left, right + 1).filter((i) => crops[i] === out) }) }
          }
          total += left
          if (left) yield { at: 'count', say: left === 1 ? `Only garden 0 works as the first one. One group more, ${total} in all.` : `Gardens 0 to ${left - 1} work as the first one. ${left} groups more, ${total} in all.`, ...draw(right, { good: range(0, left), gone: [] }) }
        }
        yield { at: 'end', say: `The last garden was reached. ${total === 1 ? 'One group has' : `${total || 'No'} groups have`} enough swaps.`, ...draw(crops.length - 1) }
        return total
      },
      code: {
        python: `
def busy_groups(crops, k):
    many = {}
    left = pairs = total = 0
    for crop in crops:
        same = many.get(crop, 0)                 #@ join
        pairs += same                            #@ join
        many[crop] = same + 1                    #@ join
        while pairs >= k:
            many[crops[left]] -= 1               #@ leave
            pairs -= many[crops[left]]           #@ leave
            left += 1                            #@ leave
        total += left                            #@ count
    return total                                 #@ end
`,
        js: `
function busyGroups(crops, k) {
  const many = new Map();
  let left = 0, pairs = 0, total = 0;
  for (const crop of crops) {
    const same = many.get(crop) || 0;                //@ join
    pairs += same;                                   //@ join
    many.set(crop, same + 1);                        //@ join
    while (pairs >= k) {
      const stay = many.get(crops[left]) - 1;        //@ leave
      many.set(crops[left], stay);                   //@ leave
      pairs -= stay;                                 //@ leave
      left++;                                        //@ leave
    }
    total += left;                                   //@ count
  }
  return total;                                      //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static long busyGroups(int[] crops, int k) {
    Map<Integer, Integer> many = new HashMap<>();
    int left = 0, pairs = 0;
    long total = 0;
    for (int crop : crops) {
      int same = many.getOrDefault(crop, 0);         //@ join
      pairs += same;                                 //@ join
      many.put(crop, same + 1);                      //@ join
      while (pairs >= k) {
        int stay = many.get(crops[left]) - 1;        //@ leave
        many.put(crops[left], stay);                 //@ leave
        pairs -= stay;                               //@ leave
        left++;                                      //@ leave
      }
      total += left;                                 //@ count
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long busyGroups(const vector<int>& crops, int k) {
  unordered_map<int, int> many;
  int left = 0, pairs = 0;
  long long total = 0;
  for (int crop : crops) {
    int same = many[crop]++;                         //@ join
    pairs += same;                                   //@ join
    while (pairs >= k) {
      int stay = --many[crops[left]];                //@ leave
      pairs -= stay;                                 //@ leave
      left++;                                        //@ leave
    }
    total += left;                                   //@ count
  }
  return total;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Puts two and two together',
      js: `
function busyGroups(crops, k) {
  const many = new Map();
  let left = 0, pairs = 0, total = 0;
  for (const crop of crops) {
    many.set(crop, (many.get(crop) || 0) + 1);
    if (many.get(crop) % 2 === 0) pairs++;
    while (pairs >= k) {
      const count = many.get(crops[left]);
      if (count % 2 === 0) pairs--;
      many.set(crops[left++], count - 1);
    }
    total += left;
  }
  return total;
}
`,
    },
    {
      name: 'Counts one for each copy',
      js: `
function busyGroups(crops, k) {
  const many = new Map();
  let left = 0, pairs = 0, total = 0;
  for (const crop of crops) {
    if (many.get(crop)) pairs++;
    many.set(crop, (many.get(crop) || 0) + 1);
    while (pairs >= k) {
      const stay = many.get(crops[left]) - 1;
      if (stay > 0) pairs--;
      many.set(crops[left++], stay);
    }
    total += left;
  }
  return total;
}
`,
    },
    {
      name: 'Counts only groups with exactly k',
      js: `
function busyGroups(crops, k) {
  const atLeast = (wanted) => {
    const many = new Map();
    let left = 0, pairs = 0, total = 0;
    for (const crop of crops) {
      pairs += many.get(crop) || 0;
      many.set(crop, (many.get(crop) || 0) + 1);
      while (pairs >= wanted) {
        const stay = many.get(crops[left]) - 1;
        many.set(crops[left++], stay);
        pairs -= stay;
      }
      total += left;
    }
    return total;
  };
  return atLeast(k) - atLeast(k + 1);
}
`,
    },
    {
      name: 'Counts one group for each end',
      js: `
function busyGroups(crops, k) {
  const many = new Map();
  let left = 0, pairs = 0, total = 0;
  for (const crop of crops) {
    pairs += many.get(crop) || 0;
    many.set(crop, (many.get(crop) || 0) + 1);
    if (pairs >= k) total++;
    while (pairs >= k) {
      const stay = many.get(crops[left]) - 1;
      many.set(crops[left++], stay);
      pairs -= stay;
    }
  }
  return total;
}
`,
    },
    {
      name: 'Takes off one swap too many',
      js: `
function busyGroups(crops, k) {
  const many = new Map();
  let left = 0, pairs = 0, total = 0;
  for (const crop of crops) {
    pairs += many.get(crop) || 0;
    many.set(crop, (many.get(crop) || 0) + 1);
    while (pairs >= k) {
      pairs -= many.get(crops[left]);
      many.set(crops[left], many.get(crops[left]) - 1);
      left++;
    }
    total += left;
  }
  return total;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function busyGroups(crops, k) {
  const many = new Map();
  let left = 0, pairs = 0, total = 0;
  for (const crop of crops) {
    pairs += many.get(crop) || 0;
    many.set(crop, (many.get(crop) || 0) + 1);
    while (pairs >= k) {
      const stay = many.get(crops[left]) - 1;
      many.set(crops[left++], stay);
      pairs -= stay;
    }
    total = (total + left) | 0;
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'One swap for each further garden', text: 'The third garden with beans has two partners, the fourth has three. So a newcomer adds the number of equal ones that are there already, and not just one.', wrong: 'Counts one for each copy', shows: { crops: [6, 6, 6, 6], k: 3 } },
    { title: 'Taking off a pair with itself', text: 'When a garden leaves, its vegetable has to be counted down first. Only the gardens that stay were its partners. Whoever subtracts the old count takes off one swap too many each time.', wrong: 'Takes off one swap too many', shows: { crops: [8, 8, 1, 5, 5, 5], k: 3 } },
    { title: 'Counting only the shortest group', text: 'If a group has enough, every group that begins further left has enough too. All of them count, and their number is the position of the left border.', wrong: 'Counts one group for each end', shows: { crops: [9, 1, 1], k: 1 } },
    { title: 'A total that is too small for the count', text: 'With 200,000 gardens that all grew the same there are 19,999,900,000 groups. In Java and C++ the total needs the type `long` or `long long`.' },
  ],
  questions: [
    { q: 'How would I count the groups with exactly k swaps?', a: 'Take those with at least k and subtract those with at least k + 1. Both numbers come from the same function. Directly it is hard, because the number of swaps can jump over k.' },
    { q: 'Do the swaps in the window need 64 bits as well?', a: 'Not here. Before a garden joins there are fewer than k swaps, and it adds less than 200,000. So the number stays below 1,000,200,000, which fits into 32 bits.' },
    { q: 'Could I keep a window that has just enough, instead of one with too few?', a: 'Yes, but then you have to look ahead: would it still be enough without the leftmost garden? Letting gardens go until it is too few needs no such question, and the border then is the number you want.' },
  ],
  related: ['count-equal-pairs', 'count-stretches-with-exactly-k-kinds', 'count-stretches-with-small-product', 'stretches-with-all-three-letters'],
}
