const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const species = (n) => `${n} ${n === 1 ? 'species' : 'different species'}`
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

export default {
  rank: 209,
  title: 'How many different values in every window',
  also: ['distinct elements in every window of size k', 'count distinct in sliding window'],
  level: 'medium',
  tags: ['sliding window', 'hash map', 'counting', 'difference array'],
  topics: ['hash-tables', 'arrays'],
  about: 'A window of k places moves over a list. Say for every place where it stops how many different values it holds.',

  task: [
    'Somebody watches birds and notes the species of each one as a number, in the order in which they come. That is the list `birds`. A screen beside the notebook shows how many different species were among the last `k` birds.',
    'Return all numbers that the screen shows. The first one comes as soon as `k` birds have been noted, then there is one after each further bird. For n birds these are n − k + 1 numbers.',
  ],
  call: {
    name: 'speciesOnScreen',
    takes: {
      birds: { type: 'int[]', label: 'Species of each bird', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'Birds in the window k', min: 1, max: 100000, most: 10 },
    },
    gives: 'int[]',
    valid: ({ birds, k }) => (k > birds.length ? `Birds in the window k: the list has only ${birds.length} ${birds.length === 1 ? 'bird' : 'birds'}, so k can be ${birds.length} at most.` : undefined),
  },
  examples: [
    { in: { birds: [4, 7, 4, 4, 4, 9, 7], k: 3 }, out: [2, 2, 1, 2, 3], why: 'The third window holds 4, 4, 4, which is a single species. When a 4 leaves it, two others are still there, so the 4 goes on counting.' },
    { in: { birds: [6, 1, 6, 1], k: 4 }, out: [2], why: 'The window covers the whole list, so there is only one number.' },
    { in: { birds: [5, 5, 8], k: 1 }, out: [1, 1, 1], why: 'With one bird in the window there is always exactly one species.' },
  ],
  limits: [
    { is: '1 to 100,000 birds, k from 1 to their number', so: 'With k at half of the list there are 50,001 windows of 50,000 birds, 2.5 billion in all.', met: ({ birds, k }) => birds.length === 100000 && k === 50000 },
    { is: 'Species numbers from 0 to 1,000,000,000', so: 'There is no room for a count for every possible number. Take a map for those that occur.' },
  ],
  hints: [
    'From one window to the next only two birds change. Which two?',
    'The bird that leaves takes its species along only if no other bird of this species is in the window. What do you have to know for that?',
    'Keep a map from species to number of birds in the window. How many entries it has is what the screen shows.',
  ],
  asks: {
    views: { birds: { type: 'row', label: 'species of each bird' }, screen: { type: 'row', label: 'what the screen shows', index: false } },
    *steps({ birds }) {
      const draw = (say, tone = {}, window, screen = [], now = []) => ({ say, birds: { cells: birds, tone, span: window ? { window } : {} }, screen: { cells: range(0, 5).map((i) => screen[i] ?? null), tone: { good: now } } })
      yield draw('Seven birds, equal numbers mean the same species. The screen shows how many different species were among the last three birds.')
      yield draw('After two birds it shows nothing yet, because three are needed.', { bad: [0, 1] })
      yield draw('Now there are three: 4, 7 and 4. The 4 is there twice and counts once, so the screen shows 2.', { pair: [0, 2], good: [1] }, [0, 2], [2], [0])
      yield draw('One bird further it is 7, 4, 4. Again 2.', { pair: [2, 3], good: [1], gone: [0] }, [1, 3], [2, 2], [1])
      yield draw('Then come 4, 4, 4, all of one species. The 7 has left the window and does not count any more.', { good: [2, 3, 4], gone: [0], bad: [1] }, [2, 4], [2, 2, 1], [2])
      yield draw('4, 4, 9 are 2 species, and 4, 9, 7 are 3.', { good: [4, 5, 6], gone: [0, 1, 2, 3] }, [4, 6], [2, 2, 1, 2, 3], [3, 4])
      yield draw('Return the five numbers in this order.', {}, undefined, [2, 2, 1, 2, 3], [0, 1, 2, 3, 4])
    },
  },
  cases: [
    { name: 'One bird', in: { birds: [3], k: 1 } },
    { name: 'All of one species', in: { birds: [2, 2, 2, 2, 2], k: 3 } },
    { name: 'All of them different', in: { birds: [1, 2, 3, 4, 5], k: 2 } },
    { name: 'A species comes back in the next window', in: { birds: [1, 2, 3, 1, 2, 3], k: 3 } },
    { name: 'A species is gone for a while', in: { birds: [8, 3, 3, 3, 8, 3], k: 3 } },
    { name: 'The first two are equal', in: { birds: [5, 5, 1, 2, 5], k: 3 } },
    { name: 'The same bird comes and goes', in: { birds: [1, 9, 1, 9, 1, 9, 1], k: 2 } },
    { name: 'Smallest and largest number', in: { birds: [0, 1000000000, 0, 999999999, 1000000000], k: 3 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => ({ birds: r.ints(n, 1, n > 10 ? 300 : r.pick([2, 3, 5])), k: n > 10 ? n >> 3 : r.int(1, n) }),
  worst: (n) => ({ birds: Array.from({ length: n }, (_, i) => (i * i) % 1009), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'count-each-window',
      name: 'Count every window anew',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'There are n − k + 1 windows, and for each of them k birds go into a new set.',
      idea: 'For every window, put its birds into an empty set. A set takes each value only once, so its size is the number of different species. Then empty it and move on by one bird.',
      right: 'Each window is counted on its own and completely. What the set refuses are exactly the birds whose species it has already, and these must not count again.',
      use: 'For small windows, up to about 20 birds, or as a check for the faster ways.',
      views: { birds: { type: 'row', label: 'species of each bird' }, inside: { type: 'set', label: 'different species in the window' }, screen: { type: 'row', label: 'what the screen shows', index: false } },
      *steps({ birds, k }) {
        const n = birds.length, screen = []
        yield { at: 'begin', say: `${n === k ? 'There is one window' : `There are ${n - k + 1} windows`} of ${k} ${k === 1 ? 'bird' : 'birds'}.`, vars: { k }, birds: { cells: birds }, inside: { cells: [] }, screen: { cells: [] } }
        for (let start = 0; start + k <= n; start++) {
          const window = birds.slice(start, start + k), inside = new Set(window), again = range(start, start + k).filter((i) => birds.indexOf(birds[i], start) < i)
          screen.push(inside.size)
          yield { at: ['collect', 'show'], say: `From place ${start}: ${k < 8 ? `${listed(window)}. ` : ''}${again.length ? `${again.length === 1 ? 'One bird is' : `${again.length} birds are`} of a species that is in the set already. ` : k > 1 ? 'No species comes twice. ' : ''}The screen shows ${inside.size}.`, vars: { start, k }, birds: { cells: birds, at: { start }, span: { window: [start, start + k - 1] }, tone: { gone: range(0, start), good: range(start, start + k).filter((i) => !again.includes(i)), pair: again } }, inside: { cells: inside }, screen: { cells: screen, tone: { good: [start] } } }
        }
        yield { at: 'end', say: `The last window is done. The screen has shown ${listed(screen.length > 8 ? [...screen.slice(0, 7), '…'] : screen)}.`, vars: { k }, birds: { cells: birds }, inside: { cells: [] }, screen: { cells: screen } }
        return screen
      },
      code: {
        python: `
def species_on_screen(birds, k):
    screen = []                                    #@ begin
    for start in range(len(birds) - k + 1):
        inside = set()                             #@ collect
        for i in range(start, start + k):          #@ collect
            inside.add(birds[i])                   #@ collect
        screen.append(len(inside))                 #@ show
    return screen                                  #@ end
`,
        js: `
function speciesOnScreen(birds, k) {
  const screen = [];                               //@ begin
  for (let start = 0; start + k <= birds.length; start++) {
    const inside = new Set();                      //@ collect
    for (let i = start; i < start + k; i++) {      //@ collect
      inside.add(birds[i]);                        //@ collect
    }
    screen.push(inside.size);                      //@ show
  }
  return screen;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] speciesOnScreen(int[] birds, int k) {
    int[] screen = new int[birds.length - k + 1];  //@ begin
    for (int start = 0; start < screen.length; start++) {
      Set<Integer> inside = new HashSet<>();       //@ collect
      for (int i = start; i < start + k; i++) {    //@ collect
        inside.add(birds[i]);                      //@ collect
      }
      screen[start] = inside.size();               //@ show
    }
    return screen;                                 //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> speciesOnScreen(const vector<int>& birds, int k) {
  int n = birds.size();
  vector<int> screen;                              //@ begin
  for (int start = 0; start + k <= n; start++) {
    unordered_set<int> inside;                     //@ collect
    for (int i = start; i < start + k; i++) {      //@ collect
      inside.insert(birds[i]);                     //@ collect
    }
    screen.push_back(inside.size());               //@ show
  }
  return screen;                                   //@ end
}
`,
      },
    },
    {
      id: 'windows-of-each-bird',
      name: 'Ask each bird in which windows it counts',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each bird one look into the map and two changes in a list, then one walk to add the changes up. The size of the window does not matter.',
      idea: [
        'Turn the question round. In a window, let only the first bird of each species count. For each bird, ask: in which windows is it the first of its species?',
        'These windows begin behind the previous bird of the same species and at the latest at the bird itself. And they reach it, so they begin at most k − 1 places before it. That is a block of windows side by side.',
        'Do not add 1 to each window of the block. Write +1 at its first window and −1 behind its last one. Adding these changes up from left to right gives all numbers of the screen.',
      ],
      right: 'Every species in a window has exactly one first bird there, so it is counted once and not twice. A bird is the first one just when the window contains it, but not the previous bird of its species. That is the block described, and at its two ends the sum goes up and down by 1.',
      use: 'When all windows are asked for at the end anyway. The question “where was this value before?” also helps with ranges of any length, for which a moving window would have to walk back and forth.',
      views: { birds: { type: 'row', label: 'species of each bird' }, change: { type: 'row', label: 'change at each window' }, screen: { type: 'row', label: 'what the screen shows' } },
      *steps({ birds, k }) {
        const n = birds.length, windows = n - k + 1, change = Array(windows + 1).fill(0), last = new Map(), empty = Array(windows).fill(null)
        yield { at: 'begin', say: `${windows === 1 ? 'There is only window 0' : `The windows are numbered by their first place, 0 to ${windows - 1}`}. No bird has been asked yet.`, vars: { k }, birds: { cells: birds }, change: { cells: change }, screen: { cells: empty } }
        for (let i = 0; i < n; i++) {
          const before = last.get(birds[i]) ?? -1, from = Math.max(before + 1, i - k + 1), to = Math.min(i, windows - 1), counts = from <= to
          last.set(birds[i], i)
          if (counts) { change[Math.max(0, from)]++; change[to + 1]-- }
          const a = Math.max(0, from), where = a === to ? `window ${a}` : `the windows ${a} ${to === a + 1 ? 'and' : 'to'} ${to}`
          const why = before < 0 ? `The first ${birds[i]} stands at place ${i}.` : `The ${birds[i]} at place ${i} has another one before it, at place ${before}.`
          yield { at: counts ? ['block', 'mark'] : 'block', say: counts ? `${why} It counts in ${where}. +1 at ${a}, −1 at ${to + 1}.` : `${why} Every window that holds this bird holds that one too, so it never counts.`, vars: { i, before, from: a, to }, birds: { cells: birds, at: { i }, tone: { now: [i], ...(before >= 0 && { bad: [before] }) } }, change: { cells: change, tone: counts ? { good: [a], bad: [to + 1] } : {} }, screen: { cells: empty } }
        }
        const screen = []
        let sum = 0
        for (let w = 0; w < windows; w++) { sum += change[w]; screen.push(sum) }
        yield { at: 'sum', say: `Now add up the changes from left to right: ${listed(screen.length > 8 ? [...screen.slice(0, 7), '…'] : screen)}. That is what the screen shows.`, vars: { k }, birds: { cells: birds }, change: { cells: change, tone: { now: range(0, windows) } }, screen: { cells: screen, tone: { good: range(0, windows) } } }
        return screen
      },
      code: {
        python: `
def species_on_screen(birds, k):
    windows = len(birds) - k + 1
    change = [0] * (windows + 1)                   #@ begin
    last = {}                                      #@ begin
    for i, bird in enumerate(birds):
        first = max(last.get(bird, -1) + 1, i - k + 1)   #@ block
        end = min(i, windows - 1)                  #@ block
        last[bird] = i
        if first <= end:
            change[first] += 1                     #@ mark
            change[end + 1] -= 1                   #@ mark
    screen = []
    total = 0
    for w in range(windows):                       #@ sum
        total += change[w]                         #@ sum
        screen.append(total)                       #@ sum
    return screen
`,
        js: `
function speciesOnScreen(birds, k) {
  const windows = birds.length - k + 1;
  const change = Array(windows + 1).fill(0);       //@ begin
  const last = new Map();                          //@ begin
  birds.forEach((bird, i) => {
    const from = Math.max((last.get(bird) ?? -1) + 1, i - k + 1);   //@ block
    const to = Math.min(i, windows - 1);           //@ block
    last.set(bird, i);
    if (from <= to) {
      change[from]++;                              //@ mark
      change[to + 1]--;                            //@ mark
    }
  });
  const screen = [];
  let sum = 0;
  for (let w = 0; w < windows; w++) {              //@ sum
    sum += change[w];                              //@ sum
    screen.push(sum);                              //@ sum
  }
  return screen;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] speciesOnScreen(int[] birds, int k) {
    int windows = birds.length - k + 1;
    int[] change = new int[windows + 1];           //@ begin
    Map<Integer, Integer> last = new HashMap<>();  //@ begin
    for (int i = 0; i < birds.length; i++) {
      int from = Math.max(last.getOrDefault(birds[i], -1) + 1, i - k + 1);   //@ block
      int to = Math.min(i, windows - 1);           //@ block
      last.put(birds[i], i);
      if (from <= to) {
        change[from]++;                            //@ mark
        change[to + 1]--;                          //@ mark
      }
    }
    int[] screen = new int[windows];
    int sum = 0;
    for (int w = 0; w < windows; w++) {            //@ sum
      sum += change[w];                            //@ sum
      screen[w] = sum;                             //@ sum
    }
    return screen;
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> speciesOnScreen(const vector<int>& birds, int k) {
  int n = birds.size(), windows = n - k + 1;
  vector<int> change(windows + 1), screen;         //@ begin
  unordered_map<int, int> last;                    //@ begin
  for (int i = 0; i < n; i++) {
    int before = last.count(birds[i]) ? last[birds[i]] : -1;
    int from = max(before + 1, i - k + 1);         //@ block
    int to = min(i, windows - 1);                  //@ block
    last[birds[i]] = i;
    if (from <= to) {
      change[from]++;                              //@ mark
      change[to + 1]--;                            //@ mark
    }
  }
  int sum = 0;
  for (int w = 0; w < windows; w++) {              //@ sum
    sum += change[w];                              //@ sum
    screen.push_back(sum);                         //@ sum
  }
  return screen;
}
`,
      },
    },
    {
      id: 'one-in-one-out',
      name: 'One bird in, one bird out',
      time: 'O(n)', space: 'O(k)',
      cost: 'Each bird changes the map once when it comes and once when it goes. The map has at most k + 1 entries.',
      idea: [
        'Keep a map from species to the number of its birds in the window. How many entries the map has is the number of different species.',
        'A new bird raises the count of its species. When the window is longer than `k`, the oldest bird goes and its count falls by one. If it falls to 0, the entry is taken out of the map, or a species without a bird would still count.',
      ],
      right: 'The map is right for the empty window, and each move changes exactly the two counts that change in the window. An entry is there just when its count is at least 1, so just when a bird of this species is in the window. The number of entries is therefore what the screen has to show.',
      use: 'The usual way. It also works while the birds are still coming, and it can say at any time which species are in the window and how often.',
      views: { birds: { type: 'row', label: 'species of each bird' }, count: { type: 'map', label: 'birds per species in the window' }, screen: { type: 'row', label: 'what the screen shows', index: false } },
      *steps({ birds, k }) {
        const n = birds.length, count = new Map(), screen = []
        yield { at: 'begin', say: `Wanted for each window of ${k} ${k === 1 ? 'bird' : 'birds'}: how many species it holds. The map counts the birds of each species, so its entries are the answer. It is empty.`, vars: { k }, birds: { cells: birds }, count: { pairs: [] }, screen: { cells: [] } }
        for (let i = 0; i < n; i++) {
          const bird = birds[i], known = count.has(bird), out = i - k, left = Math.max(0, out + 1)
          count.set(bird, (count.get(bird) ?? 0) + 1)
          const comes = known ? `Another ${bird} comes in, that makes ${count.get(bird)}.` : `A ${bird} comes in, a new species.`
          if (out < 0) {
            const full = i === k - 1
            if (full) screen.push(count.size)
            yield { at: full ? ['take', 'show'] : 'take', say: `${comes} ${full ? `Now the window is full, with ${species(count.size)}.` : `${i + 1} of ${k} birds are there, the screen stays dark.`}`, vars: { i, k }, birds: { cells: birds, at: { i }, span: { window: [0, i] }, tone: { [full ? 'good' : 'pair']: range(0, i + 1) } }, count: { pairs: count, tone: { now: [bird] } }, screen: { cells: screen, tone: full ? { good: [0] } : {} } }
            continue
          }
          const old = birds[out], rest = count.get(old) - 1
          count.set(old, rest)
          yield { at: ['take', 'drop'], say: `${comes} The ${old} at place ${out} goes, ${rest ? `${rest === 1 ? 'one' : rest} of its species ${rest === 1 ? 'is' : 'are'} left` : 'it was the last one. Its entry has to go too'}.`, vars: { i, k }, birds: { cells: birds, at: { i }, span: { window: [left, i] }, tone: { gone: range(0, out), bad: [out], now: [i], pair: range(left, i) } }, count: { pairs: count, tone: { now: [bird], bad: [old] } }, screen: { cells: screen } }
          if (!rest) count.delete(old)
          screen.push(count.size)
          yield { at: rest ? 'show' : ['gone', 'show'], say: `The map has ${count.size} ${count.size === 1 ? 'entry' : 'entries'}, so the screen shows ${count.size}.`, vars: { i, k }, birds: { cells: birds, at: { i }, span: { window: [left, i] }, tone: { gone: range(0, left), good: range(left, i + 1) } }, count: { pairs: count, tone: { good: [...count.keys()] } }, screen: { cells: screen, tone: { good: [screen.length - 1] } } }
        }
        yield { at: 'end', say: `The last bird is noted. The screen has shown ${screen.length === 1 ? 'one number' : `${screen.length} numbers`}.`, vars: { k }, birds: { cells: birds }, count: { pairs: count }, screen: { cells: screen } }
        return screen
      },
      code: {
        python: `
def species_on_screen(birds, k):
    count, screen = {}, []                         #@ begin
    for i, bird in enumerate(birds):
        count[bird] = count.get(bird, 0) + 1       #@ take
        if i >= k:
            old = birds[i - k]                     #@ drop
            count[old] -= 1                        #@ drop
            if count[old] == 0:                    #@ drop
                del count[old]                     #@ gone
        if i >= k - 1:
            screen.append(len(count))              #@ show
    return screen                                  #@ end
`,
        js: `
function speciesOnScreen(birds, k) {
  const count = new Map(), screen = [];            //@ begin
  for (let i = 0; i < birds.length; i++) {
    count.set(birds[i], (count.get(birds[i]) ?? 0) + 1);   //@ take
    if (i >= k) {
      const old = birds[i - k], rest = count.get(old) - 1;   //@ drop
      if (rest > 0) count.set(old, rest);          //@ drop
      else count.delete(old);                      //@ gone
    }
    if (i >= k - 1) screen.push(count.size);       //@ show
  }
  return screen;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] speciesOnScreen(int[] birds, int k) {
    Map<Integer, Integer> count = new HashMap<>(); //@ begin
    int[] screen = new int[birds.length - k + 1];  //@ begin
    for (int i = 0; i < birds.length; i++) {
      count.merge(birds[i], 1, Integer::sum);      //@ take
      if (i >= k) {
        int old = birds[i - k], rest = count.get(old) - 1;   //@ drop
        if (rest > 0) count.put(old, rest);        //@ drop
        else count.remove(old);                    //@ gone
      }
      if (i >= k - 1) screen[i - k + 1] = count.size();   //@ show
    }
    return screen;                                 //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> speciesOnScreen(const vector<int>& birds, int k) {
  unordered_map<int, int> count;                   //@ begin
  vector<int> screen;                              //@ begin
  for (int i = 0; i < (int)birds.size(); i++) {
    count[birds[i]]++;                             //@ take
    if (i >= k) {
      int old = birds[i - k];                      //@ drop
      if (--count[old] == 0) count.erase(old);     //@ drop gone
    }
    if (i >= k - 1) screen.push_back(count.size());   //@ show
  }
  return screen;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Crosses a species out as soon as one of its birds leaves',
      js: `
function speciesOnScreen(birds, k) {
  const inside = new Set(), screen = [];
  for (let i = 0; i < birds.length; i++) {
    if (i >= k) inside.delete(birds[i - k]);
    inside.add(birds[i]);
    if (i >= k - 1) screen.push(inside.size);
  }
  return screen;
}
`,
    },
    {
      name: 'Leaves species with a count of 0 in the map',
      js: `
function speciesOnScreen(birds, k) {
  const count = new Map(), screen = [];
  for (let i = 0; i < birds.length; i++) {
    count.set(birds[i], (count.get(birds[i]) ?? 0) + 1);
    if (i >= k) count.set(birds[i - k], count.get(birds[i - k]) - 1);
    if (i >= k - 1) screen.push(count.size);
  }
  return screen;
}
`,
    },
    {
      name: 'Counts only species that are in the window once',
      js: `
function speciesOnScreen(birds, k) {
  const screen = [];
  for (let start = 0; start + k <= birds.length; start++) {
    const window = birds.slice(start, start + k);
    screen.push(window.filter((x) => window.indexOf(x) === window.lastIndexOf(x)).length);
  }
  return screen;
}
`,
    },
    {
      name: 'Shows a number for windows that are not full yet',
      js: `
function speciesOnScreen(birds, k) {
  return birds.map((_, i) => new Set(birds.slice(Math.max(0, i - k + 1), i + 1)).size);
}
`,
    },
  ],
  mistakes: [
    { title: 'Using a set for the window', text: 'A set does not know how many birds of a species are inside. If one of three leaves, the set drops the species, although two are still there.', wrong: 'Crosses a species out as soon as one of its birds leaves', shows: { birds: [4, 4, 9], k: 2 } },
    { title: 'Leaving empty entries in the map', text: 'A count of 0 is still an entry, and the size of the map counts it. Take the entry out when the last bird of its species leaves.', wrong: 'Leaves species with a count of 0 in the map', shows: { birds: [7, 4, 4], k: 2 } },
    { title: 'Mixing up “different” and “only once”', text: 'A species that comes three times in the window is one species, not none. The question is how many kinds there are, not how many are alone.', wrong: 'Counts only species that are in the window once', shows: { birds: [6, 6, 2], k: 3 } },
    { title: 'Beginning too early', text: 'The first number comes when k birds are there. Whoever writes one down after every bird returns n numbers instead of n − k + 1.', wrong: 'Shows a number for windows that are not full yet', shows: { birds: [3, 8, 3], k: 2 } },
  ],
  questions: [
    { q: 'Should the old bird leave before or after the new one comes in?', a: 'Both work with counts, if you look at the size of the map only when both have been done. If the two are of the same species, the count goes up and down again, and the entry stays.' },
    { q: 'How do I find the number of different values in any range, not only in windows of length k?', a: 'Sort the questions by their right end and walk once through the list. For each value only its last place so far counts as 1, in a Fenwick tree. The sum from the left end on is the answer, in log n steps for each question.' },
    { q: 'What is the difference to the longest stretch without a repeat?', a: 'There the length of the window changes and is the answer. Here the length is fixed, and the content is the answer. If the screen shows k somewhere, there is a stretch of k values without a repeat.' },
    { q: 'Can I save the map when the numbers are small?', a: 'Yes. If all numbers are below 1,000 or so, take a list of counts and a separate number for how many of them are above 0. It goes up when a count changes from 0 to 1, and down when it changes from 1 to 0.' },
  ],
  related: ['longest-stretch-with-at-most-k-kinds', 'largest-value-in-every-window', 'largest-sum-of-k-neighbours'],
}
