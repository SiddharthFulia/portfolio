const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const minutes = (n) => count(n, 'minute')

// One bar for each skier, from the start to the finish. Equal times are bars of equal length.
const raceOf = (finish, upTo = finish.length, tone = {}, name = (i) => String(i)) => ({ bars: range(0, upTo).map((i) => [i, finish[i], name(i)]), row: range(0, upTo), tone })
// How two skiers started and arrived, in words
const inWords = (finish, i, j) => {
  const later = finish[j] - finish[i]
  return `Skier ${j} started ${minutes(j - i)} after skier ${i} and arrived ${later > 0 ? `${minutes(later)} after` : later < 0 ? `${minutes(-later)} before` : 'together with'} skier ${i}.`
}

export default {
  rank: 683,
  title: 'Pairs that keep their distance',
  also: ['count bad pairs', 'number of bad pairs', 'pairs with equal index difference', 'count nice pairs by index'],
  level: 'medium',
  tags: ['hash map', 'counting'],
  topics: ['hash-tables'],
  about: 'Skiers start one minute apart. Count the pairs that arrive exactly as far apart as they started, and the others.',

  task: [
    'In a ski race the skiers start one minute apart: skier 0 at minute 0, skier 1 at minute 1, and so on. `finish[i]` is the minute at which skier i arrives.',
    'Two skiers keep their distance if the one who started later also arrives later, by just as many minutes as at the start. Return two numbers: how many pairs of skiers keep their distance, and how many do not.',
  ],
  call: {
    name: 'keptAndChanged',
    takes: { finish: { type: 'int[]', label: 'Minute of arrival', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 14 } },
    gives: 'long[]',
    valid: ({ finish }) => { const i = finish.findIndex((x, at) => x <= at); return i < 0 ? undefined : `Skier ${i} starts at minute ${i}, so the arrival has to be later than that.` },
  },
  examples: [
    { in: { finish: [5, 8, 7, 10, 9, 10] }, out: [7, 8], why: 'Skiers 0 and 2 started 2 minutes apart and arrive 2 minutes apart: 5 and 7. Six more pairs do so. Skiers 1 and 2 are not among them, because 2 overtook 1.' },
    { in: { finish: [4, 5, 6, 7] }, out: [6, 0], why: 'All four are equally fast. They arrive one minute apart, just as they started.' },
    { in: { finish: [9, 9, 9] }, out: [0, 3], why: 'All arrive in the same minute. Nobody is as far behind as at the start.' },
  ],
  limits: [
    { is: '1 to 100,000 skiers', so: 'That is up to 5 billion pairs. Comparing all of them takes too long, and their number is too large for 32 bits.' },
    { is: 'Arrivals between minute 1 and minute 1,000,000,000', so: 'A list with a place for each possible time would be too large. A map only holds the times that occur.' },
  ],
  hints: [
    'The condition joins four numbers: two starts and two arrivals. Can you sort them so that everything about one skier stands on one side?',
    'finish[j] − finish[i] = j − i is the same as finish[j] − j = finish[i] − i. What is finish[i] − i in the story?',
    'Now it only matters which skiers needed equally long. Count those pairs. How do you get the others without looking at them?',
  ],
  asks: {
    views: { race: { type: 'intervals', label: 'race: a bar from start to finish' } },
    *steps({ finish }) {
      const n = finish.length, own = finish.map((x, i) => x - i)
      yield { say: 'Six skiers, one bar for each. The bar begins at the start, one minute later each time, and ends at the finish.', race: raceOf(finish) }
      yield { say: `${inWords(finish, 0, 2)} The distance is the same, so this pair counts as kept.`, race: raceOf(finish, n, { good: [0, 2] }) }
      yield { say: `${inWords(finish, 0, 1)} This distance has changed.`, race: raceOf(finish, n, { bad: [0, 1] }) }
      yield { say: `${inWords(finish, 1, 2)} It is one minute again, but the other way round. That is a change too.`, race: raceOf(finish, n, { bad: [1, 2] }) }
      yield { say: 'Look at the bars: a pair keeps its distance when both bars are equally long. Here are two lengths, 5 and 7.', race: raceOf(finish, n, { good: range(0, n).filter((i) => own[i] === 5), pair: range(0, n).filter((i) => own[i] === 7) }, (i) => String(own[i])) }
      yield { say: 'Six skiers make 15 pairs. 7 of them keep their distance and 8 do not. The answer is 7 and 8.', vars: { answer: '7, 8' }, race: raceOf(finish) }
    },
  },
  cases: [
    { name: 'A skier alone', in: { finish: [3] } },
    { name: 'The second one overtakes', in: { finish: [6, 5] } },
    { name: 'Two who overtake by the same distance', in: { finish: [8, 6, 6, 5] } },
    { name: 'Equal times, far apart', in: { finish: [3, 9, 8, 6, 7] } },
    { name: 'Everyone slower than the one before', in: { finish: [1, 3, 5, 7, 9] } },
    { name: 'Two groups that take turns', in: { finish: [2, 7, 4, 9, 6, 11] } },
    { name: 'Arrival and start add up to the same', in: { finish: [12, 11, 10, 9, 8] } },
    { name: 'The latest arrivals', in: { finish: [1000000000, 1000000000, 999999999, 4] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 7)) {
    if (n <= 7) return { finish: range(0, n).map((i) => i + r.int(2, 6)) }
    const times = r.ints(r.int(5, 60), 100000, 900000000)
    return { finish: range(0, n).map((i) => i + r.pick(times)) }
  },
  worst: (n) => ({ finish: range(0, n).map((i) => i + 5) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every two skiers',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each skier is compared with all who started later. For 100,000 skiers that is about 5 billion comparisons.',
      idea: 'Take every pair of skiers once. Work out how far apart they started and how far apart they arrived. If the two numbers are equal, the pair is `kept`, otherwise it is `changed`.',
      right: 'Skier j started later than skier i, so `j - i` is above zero. If j overtook i, `finish[j] - finish[i]` is below zero, and the two cannot be equal. So only pairs in the same order and at the same distance are counted as kept.',
      use: 'For a few hundred skiers, and to check the quick way.',
      views: { race: { type: 'intervals', label: 'race: a bar from start to finish' } },
      *steps({ finish }) {
        const n = finish.length
        let kept = 0, changed = 0
        yield { at: 'begin', say: `${count(n, 'skier')}. Both counts begin at 0.`, vars: { kept, changed }, race: raceOf(finish) }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const same = finish[j] - finish[i] === j - i
          if (same) kept++
          else changed++
          yield { at: ['compare', same ? 'kept' : 'changed'], say: `${inWords(finish, i, j)} ${same ? 'Kept.' : 'Changed.'}`, vars: { kept, changed, i, j }, race: raceOf(finish, n, { [same ? 'good' : 'bad']: [i, j] }) }
        }
        yield { at: 'end', say: `All pairs are done: ${kept} kept, ${changed} changed.`, vars: { kept, changed }, race: raceOf(finish) }
        return [kept, changed]
      },
      code: {
        python: `
def kept_and_changed(finish):
    kept = changed = 0                                   #@ begin
    for i in range(len(finish)):
        for j in range(i + 1, len(finish)):
            if finish[j] - finish[i] == j - i:           #@ compare
                kept += 1                                #@ kept
            else:
                changed += 1                             #@ changed
    return [kept, changed]                               #@ end
`,
        js: `
function keptAndChanged(finish) {
  let kept = 0, changed = 0;                             //@ begin
  for (let i = 0; i < finish.length; i++) {
    for (let j = i + 1; j < finish.length; j++) {
      if (finish[j] - finish[i] === j - i) {             //@ compare
        kept++;                                          //@ kept
      } else {
        changed++;                                       //@ changed
      }
    }
  }
  return [kept, changed];                                //@ end
}
`,
        java: `
class Solution {
  static long[] keptAndChanged(int[] finish) {
    long kept = 0, changed = 0;                          //@ begin
    for (int i = 0; i < finish.length; i++) {
      for (int j = i + 1; j < finish.length; j++) {
        if (finish[j] - finish[i] == j - i) {            //@ compare
          kept++;                                        //@ kept
        } else {
          changed++;                                     //@ changed
        }
      }
    }
    return new long[] {kept, changed};                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> keptAndChanged(const vector<int>& finish) {
  int n = finish.size();
  long long kept = 0, changed = 0;                       //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      if (finish[j] - finish[i] == j - i) {              //@ compare
        kept++;                                          //@ kept
      } else {
        changed++;                                       //@ changed
      }
    }
  }
  return {kept, changed};                                //@ end
}
`,
      },
    },
    {
      id: 'sort-the-times',
      name: 'Work out the times needed and sort them',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One subtraction for each skier, then the sorting, then one walk over the sorted times. The sorting takes most of it.',
      idea: [
        'Look at the condition for a kept pair: `finish[j] - finish[i] = j - i`. Move what belongs to skier j to the left and what belongs to skier i to the right: `finish[j] - j = finish[i] - i`.',
        'Arrival minus start is the time a skier needed. So a pair keeps its distance exactly when both needed equally long. Sort these times, and equal ones stand side by side.',
        'Walk along the sorted times and count how many equal ones stood just before: `equal`. Each of them makes a kept pair with the new one. All other pairs have changed.',
      ],
      right: 'Moving a number to the other side does not change whether an equation is true, so “same distance” and “same time” mean the same for every pair. After sorting, all skiers with the same time stand in one group. In a group the second one finds one before it, the third one two, and so on: every pair of the group is counted once.',
      use: 'When there is no map at hand, or the times are wanted in order anyway.',
      views: { race: { type: 'intervals', label: 'race: each bar with the time needed' }, times: { type: 'row', label: 'times: the times needed' } },
      *steps({ finish }) {
        const n = finish.length, own = finish.map((x, i) => x - i), order = range(0, n).sort((a, b) => own[a] - own[b]), times = order.map((i) => own[i]), name = (i) => String(own[i])
        let kept = 0, equal = 0
        yield { at: 'times', say: 'Work out for each skier: arrival minus start. That is the length of the bar.', vars: { kept }, race: raceOf(finish, n, {}, name), times: { cells: own, ids: range(0, n) } }
        yield { at: 'sort', say: 'Sort these times. Which skier a time belongs to does not matter any more.', vars: { kept }, race: raceOf(finish, n, {}, name), times: { cells: times, ids: order } }
        for (let i = 1; i < n; i++) {
          const same = times[i] === times[i - 1]
          equal = same ? equal + 1 : 0
          kept += equal
          const group = range(i - equal, i), bars = { now: [order[i]], good: group.map((x) => order[x]) }
          yield { at: ['walk', same ? 'same' : 'new', 'pairs'], say: same ? `${times[i]} again. ${count(equal, 'equal time')} just before it: ${count(equal, 'new pair')}.` : `${times[i]} is another time than ${times[i - 1]}. A new group begins, and no pair is added.`, vars: { kept, i, equal }, race: raceOf(finish, n, bars, name), times: { cells: times, ids: order, at: { i }, tone: { now: [i], good: group } } }
        }
        const all = (n * (n - 1)) / 2
        yield { at: 'end', say: `${count(n, 'skier')} make ${count(all, 'pair')}. ${kept} kept their distance, so ${all} − ${kept} = ${all - kept} did not.`, vars: { kept, all }, race: raceOf(finish, n, {}, name), times: { cells: times, ids: order } }
        return [kept, all - kept]
      },
      code: {
        python: `
def kept_and_changed(finish):
    n = len(finish)
    times = [finish[i] - i for i in range(n)]    #@ times
    times.sort()                                 #@ sort
    kept = equal = 0
    for i in range(1, n):                        #@ walk
        if times[i] == times[i - 1]:
            equal += 1                           #@ same
        else:
            equal = 0                            #@ new
        kept += equal                            #@ pairs
    pairs = n * (n - 1) // 2                     #@ end
    return [kept, pairs - kept]                  #@ end
`,
        js: `
function keptAndChanged(finish) {
  const n = finish.length;
  const times = finish.map((minute, i) => minute - i);   //@ times
  times.sort((a, b) => a - b);                   //@ sort
  let kept = 0, equal = 0;
  for (let i = 1; i < n; i++) {                  //@ walk
    if (times[i] === times[i - 1]) {
      equal++;                                   //@ same
    } else {
      equal = 0;                                 //@ new
    }
    kept += equal;                               //@ pairs
  }
  const pairs = (n * (n - 1)) / 2;               //@ end
  return [kept, pairs - kept];                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] keptAndChanged(int[] finish) {
    int n = finish.length;
    int[] times = new int[n];
    for (int i = 0; i < n; i++) {
      times[i] = finish[i] - i;                  //@ times
    }
    Arrays.sort(times);                          //@ sort
    long kept = 0;
    int equal = 0;
    for (int i = 1; i < n; i++) {                //@ walk
      if (times[i] == times[i - 1]) {
        equal++;                                 //@ same
      } else {
        equal = 0;                               //@ new
      }
      kept += equal;                             //@ pairs
    }
    long pairs = (long) n * (n - 1) / 2;         //@ end
    return new long[] {kept, pairs - kept};      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> keptAndChanged(const vector<int>& finish) {
  int n = finish.size();
  vector<int> times(n);
  for (int i = 0; i < n; i++) {
    times[i] = finish[i] - i;                    //@ times
  }
  sort(times.begin(), times.end());              //@ sort
  long long kept = 0, equal = 0;
  for (int i = 1; i < n; i++) {                  //@ walk
    if (times[i] == times[i - 1]) {
      equal++;                                   //@ same
    } else {
      equal = 0;                                 //@ new
    }
    kept += equal;                               //@ pairs
  }
  long long pairs = (long long)n * (n - 1) / 2;  //@ end
  return {kept, pairs - kept};                   //@ end
}
`,
      },
    },
    {
      id: 'own-time',
      name: 'Ask a map how many needed equally long',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each skier one subtraction, one look into the map and one entry. The map holds at most one entry for each skier.',
      idea: [
        'As before, the pair turns into one number for each skier: `finish[i] - i`, the time needed. Two skiers keep their distance exactly when these numbers are equal. So a new skier only has to know how many of those before had the same one.',
        'A map answers that at once. Go through the skiers, add the count for their time to `kept`, then raise this count by one. Nothing has to be sorted.',
        'All other pairs have changed: take the kept ones off the n · (n − 1) / 2 pairs there are.',
      ],
      right: '“Same distance” and “same time” mean the same for every pair, as the rewritten equation shows. Each kept pair is counted once, when the later of the two is reached: by then the earlier one is in the map, and later ones are not. And since a pair is either kept or changed, the rest needs no look at all.',
      use: 'Whenever a condition joins two places and two values. Try to bring each place to its own value: the pairs turn into equal numbers, and a map can count those.',
      views: { race: { type: 'intervals', label: 'race: each bar with the time needed' }, seen: { type: 'map', label: 'seen: time needed → how many skiers' } },
      *steps({ finish }) {
        const n = finish.length, own = finish.map((x, i) => x - i), seen = new Map(), name = (i) => String(own[i])
        let kept = 0
        yield { at: 'begin', say: 'Nobody has been looked at yet, so the map is empty.', vars: { kept }, race: raceOf(finish, n, { gone: range(0, n) }, () => ''), seen: { pairs: seen } }
        for (let i = 0; i < n; i++) {
          const time = own[i], before = seen.get(time) ?? 0, twins = range(0, i).filter((x) => own[x] === time)
          kept += before
          const tone = { now: [i], good: twins, gone: range(i + 1, n) }
          yield { at: ['time', 'pairs'], say: `Skier ${i} needed ${finish[i]} − ${i} = ${minutes(time)}. ${before ? `${count(before, 'skier')} before needed ${time} too: ${count(before, 'new pair')}.` : 'Nobody before needed this long.'}`, vars: { kept, i, time }, race: raceOf(finish, n, tone, (x) => (x <= i ? name(x) : '')), seen: { pairs: seen, tone: before ? { good: [time] } : {} } }
          seen.set(time, before + 1)
          yield { at: 'note', say: `Write it down: ${count(before + 1, 'skier')} with ${minutes(time)} so far.`, vars: { kept, i, time }, race: raceOf(finish, n, { now: [i], gone: range(i + 1, n) }, (x) => (x <= i ? name(x) : '')), seen: { pairs: seen, tone: { now: [time] } } }
        }
        const all = (n * (n - 1)) / 2
        yield { at: 'end', say: `${count(n, 'skier')} make ${n} · ${n - 1} / 2 = ${count(all, 'pair')}. ${kept} kept their distance, so ${all} − ${kept} = ${all - kept} did not.`, vars: { kept, all }, race: raceOf(finish, n, {}, name), seen: { pairs: seen } }
        return [kept, all - kept]
      },
      code: {
        python: `
def kept_and_changed(finish):
    seen = {}                                    #@ begin
    kept = 0                                     #@ begin
    for i, minute in enumerate(finish):
        time = minute - i                        #@ time
        kept += seen.get(time, 0)                #@ pairs
        seen[time] = seen.get(time, 0) + 1       #@ note
    n = len(finish)
    pairs = n * (n - 1) // 2                     #@ end
    return [kept, pairs - kept]                  #@ end
`,
        js: `
function keptAndChanged(finish) {
  const seen = new Map();                        //@ begin
  let kept = 0;                                  //@ begin
  for (let i = 0; i < finish.length; i++) {
    const time = finish[i] - i;                  //@ time
    const before = seen.get(time) ?? 0;
    kept += before;                              //@ pairs
    seen.set(time, before + 1);                  //@ note
  }
  const n = finish.length;
  const pairs = (n * (n - 1)) / 2;               //@ end
  return [kept, pairs - kept];                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] keptAndChanged(int[] finish) {
    Map<Integer, Integer> seen = new HashMap<>();   //@ begin
    long kept = 0;                               //@ begin
    for (int i = 0; i < finish.length; i++) {
      int time = finish[i] - i;                  //@ time
      int before = seen.getOrDefault(time, 0);
      kept += before;                            //@ pairs
      seen.put(time, before + 1);                //@ note
    }
    long n = finish.length;
    long pairs = n * (n - 1) / 2;                //@ end
    return new long[] {kept, pairs - kept};      //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<long long> keptAndChanged(const vector<int>& finish) {
  unordered_map<int, int> seen;                  //@ begin
  long long kept = 0, n = finish.size();         //@ begin
  for (int i = 0; i < n; i++) {
    int time = finish[i] - i;                    //@ time
    kept += seen[time];                          //@ pairs
    seen[time]++;                                //@ note
  }
  long long pairs = n * (n - 1) / 2;             //@ end
  return {kept, pairs - kept};                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares the distances without their direction',
      js: `
function keptAndChanged(finish) {
  let kept = 0, changed = 0;
  for (let i = 0; i < finish.length; i++) for (let j = i + 1; j < finish.length; j++) {
    if (Math.abs(finish[j] - finish[i]) === j - i) kept++;
    else changed++;
  }
  return [kept, changed];
}
`,
    },
    {
      name: 'Adds one pair for each repeated time, however many had it',
      js: `
function keptAndChanged(finish) {
  const seen = new Set(), n = finish.length;
  let kept = 0;
  finish.forEach((minute, i) => {
    if (seen.has(minute - i)) kept++;
    seen.add(minute - i);
  });
  return [kept, (n * (n - 1)) / 2 - kept];
}
`,
    },
    {
      name: 'Adds the place instead of taking it off',
      js: `
function keptAndChanged(finish) {
  const seen = new Map(), n = finish.length;
  let kept = 0;
  finish.forEach((minute, i) => {
    kept += seen.get(minute + i) ?? 0;
    seen.set(minute + i, (seen.get(minute + i) ?? 0) + 1);
  });
  return [kept, (n * (n - 1)) / 2 - kept];
}
`,
    },
    {
      name: 'Compares only skiers who started right after each other',
      js: `
function keptAndChanged(finish) {
  const n = finish.length;
  let kept = 0;
  for (let i = 1; i < n; i++) if (finish[i] - finish[i - 1] === 1) kept++;
  return [kept, (n * (n - 1)) / 2 - kept];
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing the direction', text: 'If you compare the sizes of the differences, an overtaking looks like a kept distance: one minute before is taken for one minute after. Leave the signs as they are.', wrong: 'Compares the distances without their direction', shows: { finish: [6, 5] } },
    { title: 'Remembering only that a time occurred', text: 'If three skiers before needed 5 minutes, the next one with 5 makes three pairs, not one. So a set is not enough, the map has to hold how many there were.', wrong: 'Adds one pair for each repeated time, however many had it', shows: { finish: [4, 5, 6] } },
    { title: 'Turning a sign while rewriting', text: 'Whoever writes `finish[i] + i` compares something else. Check the rewritten form with a small pair that you know: starts 0 and 1, arrivals 4 and 5 have to give the same number.', wrong: 'Adds the place instead of taking it off', shows: { finish: [4, 5] } },
    { title: 'Counting the changed pairs one by one', text: 'A new skier has changed the distance to everybody with another time, so you would have to add up all other entries of the map. Counting the kept ones is one look, and the rest follows from the number of all pairs.' },
    { title: 'Too small a number for the pairs', text: 'With 100,000 skiers `n * (n - 1)` is almost 10 billion. In Java and C++ `n` has to be a 64-bit number before the multiplication, not only the result.' },
  ],
  questions: [
    { q: 'Why is it allowed to move i and j to the other side?', a: 'It is ordinary arithmetic: take j away from both sides and add finish[i] to both. An equation that was true stays true, and one that was false stays false.' },
    { q: 'What would be the number if the condition were a sum?', a: 'For `finish[i] + finish[j] = i + j` the same step gives `finish[j] - j = -(finish[i] - i)`. Then you do not look for the same number in the map, but for its opposite.' },
    { q: 'Is this the same as counting equal pairs?', a: 'After the rewriting it is. That is the whole trick: a new problem turns into one that is already solved, because each skier gets the right number.' },
  ],
  related: ['count-equal-pairs', 'count-pairs-with-given-difference', 'count-pairs-whose-sum-is-divisible', 'longest-stretch-with-as-many-zeros-as-ones'],
}
