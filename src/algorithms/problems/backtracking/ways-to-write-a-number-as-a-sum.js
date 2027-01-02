const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const total = (xs) => xs.reduce((a, b) => a + b, 0)
const sumOf = (xs) => xs.join(' + ')
const chip = (xs) => xs.join(' ')
const some = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

// The choices so far as a tree that grows. A red circle stands for branches nobody enters, its note says how much hangs there.
function sprout() {
  const cells = [''], kids = [[]], lost = {}
  const add = (under, text, note) => { const id = cells.push(text) - 1; kids.push([]); kids[under].push(id); if (note) lost[id] = note; return id }
  const below = (id) => (lost[id] ?? 0) + kids[id].reduce((sum, k) => sum + below(k), 0)
  // With more than nine ends only what hangs beside the way down stays open, or a phone is too narrow.
  // A closed branch shows the sum of the red circles in it.
  const draw = (way, tone) => {
    const shown = kids.filter((k) => !k.length).length > 9 ? kids.map((k, id) => (way.includes(id) ? k : [])) : kids, seen = new Set([0, ...shown.flat()])
    const notes = Object.fromEntries([...seen].filter((id) => !shown[id].length && below(id)).map((id) => [id, `−${below(id)}`]))
    return { cells: [...cells], kids: shown.map((k) => [...k]), notes, tone: Object.fromEntries(Object.entries(tone).map(([name, ids]) => [name, ids.filter((id) => seen.has(id))])) }
  }
  return { add, draw }
}

export default {
  rank: 554,
  title: 'Ways to write a number as a sum',
  known: ['integer partitions'],
  also: ['list all partitions of a number', 'partitions of an integer', 'combinations that sum to n'],
  level: 'medium',
  tags: ['backtracking', 'recursion', 'simulation'],
  topics: ['stacks'],
  about: 'A few equal bricks are built into towers side by side. List all sets of towers, whatever their order.',

  task: [
    'Mira has a number of equal bricks. She builds towers out of them and uses up all bricks. How high the towers are and how many there are is up to her. One tower with all bricks is fine, and so are many towers with one brick each.',
    'For the given number of `bricks`, return every possible set of towers as a list of heights. The order of the towers does not count: 3 and 2 is the same as 2 and 3 and may be listed only once. The sets can come in any order, and so can the heights in each of them.',
  ],
  call: {
    name: 'towerSets',
    takes: { bricks: { type: 'int', label: 'Bricks', min: 1, max: 30, most: 6 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { bricks: 5 }, out: [[5], [4, 1], [3, 2], [3, 1, 1], [2, 2, 1], [2, 1, 1, 1], [1, 1, 1, 1, 1]], why: 'Seven sets. 1, 4 is not another one, because it is 4, 1 seen from the other side.' },
    { in: { bricks: 3 }, out: [[3], [2, 1], [1, 1, 1]], why: 'One, two or three towers.' },
    { in: { bricks: 1 }, out: [[1]], why: 'A single brick is a tower of height 1.' },
  ],
  limits: [
    { is: '1 to 30 bricks', so: 'For 30 bricks there are 5,604 sets. If the order of the towers counted, there would be 536,870,912 rows.' },
  ],
  hints: [
    'Write down all rows for 4 bricks, order and all. Which of them are the same set?',
    'Agree on one order in which every set is written, for example from the highest tower to the lowest. What does that say about the next tower while you build?',
    'Look at 3, 1, 1 for 5 bricks, with the highest towers first. Which set comes right after it if you change as little as possible at the right end?',
  ],
  asks: {
    views: { towers: { type: 'row', label: 'towers, as high as the number says', bars: true, index: false }, sets: { type: 'set', label: 'sets' } },
    *steps() {
      const all = [[5], [3, 2], [4, 1], [3, 1, 1], [2, 2, 1], [2, 1, 1, 1], [1, 1, 1, 1, 1]]
      const draw = (say, towers, look, n, good = []) => ({ say, towers: { cells: towers, tone: { [look]: range(0, towers.length) } }, sets: { cells: all.slice(0, n).map(chip), tone: { good: good.map(chip) } } })
      yield draw('Five bricks. All of them on top of each other make one tower of height 5.', [5], 'good', 1, [[5]])
      yield draw('Or two towers, one with 3 bricks and one with 2.', [3, 2], 'good', 2, [[3, 2]])
      yield draw('2 and 3 is the same set, only seen from the other side. It is not listed again.', [2, 3], 'bad', 2)
      yield draw('3 and 1 is no set for 5 bricks, because one brick is left over.', [3, 1], 'bad', 2)
      yield draw('Equal towers are allowed: 2, 2 and 1.', [2, 2, 1], 'good', 5, [[2, 2, 1]])
      yield draw('Seven sets use up 5 bricks. Return all of them.', [1, 1, 1, 1, 1], 'good', 7, all)
    },
  },
  hidden: [
    { name: 'Two bricks', in: { bricks: 2 }, breaks: 'Code that never builds two towers of the same height.', catches: ['Never builds two towers of the same height', 'Forgets the single tower'] },
    { name: 'Four bricks', in: { bricks: 4 }, breaks: 'Code that lists every order of the same towers.', catches: ['Lists every order of the same towers', 'Never builds two towers of the same height', 'Forgets the single tower', 'Rebuilds with towers of 1 only'] },
    { name: 'Six bricks', in: { bricks: 6 }, breaks: 'Code that rebuilds with towers of 1 only.', catches: ['Lists every order of the same towers', 'Never builds two towers of the same height', 'Forgets the single tower', 'Rebuilds with towers of 1 only'] },
    { name: 'Seven bricks', in: { bricks: 7 }, breaks: 'Code that forgets the single tower.', catches: ['Lists every order of the same towers', 'Never builds two towers of the same height', 'Forgets the single tower', 'Rebuilds with towers of 1 only'] },
    { name: 'Nine bricks', in: { bricks: 9 }, breaks: 'Code that lists every order of the same towers, or that rebuilds with towers of 1 only.', catches: ['Lists every order of the same towers', 'Never builds two towers of the same height', 'Forgets the single tower', 'Rebuilds with towers of 1 only'] },
    { name: 'Twelve bricks', in: { bricks: 12 }, breaks: 'Code that never builds two towers of the same height, or that forgets the single tower.', catches: ['Lists every order of the same towers', 'Never builds two towers of the same height', 'Forgets the single tower', 'Rebuilds with towers of 1 only'] },
    { name: 'Random, size 30', size: 30, make: 'random', breaks: 'Ways that are right but too slow. “Cut a row of bricks in every way” runs out of time here.', catches: ['every-row', 'Never builds two towers of the same height', 'Forgets the single tower', 'Rebuilds with towers of 1 only'] },
  ],
  same: 'any order inside too',
  random: (r, n = r.int(1, 6)) => ({ bricks: n }),

  approaches: [
    {
      id: 'every-row',
      name: 'Cut a row of bricks in every way',
      time: 'O(n · log n · 2ⁿ)', space: 'O(n · P)',
      cost: 'n bricks in a row have n − 1 gaps, and each gap is cut or not. That makes 2ⁿ⁻¹ rows: 16 for 5 bricks, 16,384 for 15 and over 500 million for 30. Each is sorted and looked up. P is the number of sets, which all have to be kept.',
      idea: [
        'Lay the bricks in a row and cut it at any gaps. The pieces are the towers. Count through all ways to cut with a number in base two: digit 1 means cut here.',
        'Many rows give the same set in another order. Sort each one from high to low, and keep it only if it is not there yet.',
      ],
      right: 'Every set of towers can be laid out as a row, so it comes up at least once. Two rows are the same set exactly when they are equal after sorting. So the store holds each set once.',
      use: 'For a handful of bricks, or to check a better solution.',
      views: { row: { type: 'row', label: 'this row, cut into towers', bars: true, index: false }, sets: { type: 'set', label: 'sets, sorted' } },
      *steps({ bricks }) {
        const rows = 2 ** (bricks - 1), found = new Map()
        const draw = (at, say, vars, towers, look, good) => ({ at, say, vars, row: { cells: towers, tone: { [look]: range(0, towers.length) } }, sets: { cells: [...found.values()].map(chip), tone: { [look === 'bad' ? 'pair' : 'good']: good } } })
        let double = 0
        for (let cut = 0; cut < rows; cut++) {
          const towers = [1]
          for (let gap = 0; gap < bricks - 1; gap++) if ((cut >> gap) & 1) towers.push(1); else towers[towers.length - 1]++
          const sorted = [...towers].sort((a, b) => b - a), key = chip(sorted), old = found.has(key), turned = chip(towers) !== key
          if (old) double++; else found.set(key, sorted)
          yield draw([...(towers.length > 1 ? ['cut'] : []), 'sort', old ? 'twice' : 'keep'], `Row ${cut + 1} of ${rows}: ${chip(towers)}. ${turned ? `Sorted it is ${key}. ` : ''}${old ? 'That is there already.' : 'It is new, keep it.'}`, { row: cut + 1, twice: double }, towers, old ? 'bad' : 'now', [key])
        }
        yield draw('end', `${some(rows, 'row')} for ${some(found.size, 'set')}. ${double ? `${double} of them ${double === 1 ? 'was' : 'were'} built for nothing.` : 'None was built twice.'}`, { row: rows, twice: double }, [], 'now', [...found.keys()])
        return [...found.values()]
      },
      code: {
        python: `
def tower_sets(bricks):
    found = set()
    for cut in range(1 << (bricks - 1)):
        towers = [1]
        for gap in range(bricks - 1):
            if cut >> gap & 1:
                towers.append(1)                    #@ cut
            else:
                towers[-1] += 1
        towers.sort(reverse=True)                   #@ sort
        if tuple(towers) not in found:              #@ twice
            found.add(tuple(towers))                #@ keep
    return [list(towers) for towers in found]       #@ end
`,
        js: `
function towerSets(bricks) {
  const found = new Map();
  for (let cut = 0; cut < 2 ** (bricks - 1); cut++) {
    const towers = [1];
    for (let gap = 0; gap < bricks - 1; gap++) {
      if (cut >> gap & 1) towers.push(1);           //@ cut
      else towers[towers.length - 1]++;
    }
    towers.sort((a, b) => b - a);                   //@ sort
    const key = towers.join(' ');
    if (!found.has(key)) {                          //@ twice
      found.set(key, towers);                       //@ keep
    }
  }
  return [...found.values()];                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> towerSets(int bricks) {
    Set<List<Integer>> found = new HashSet<>();
    for (int cut = 0; cut < 1 << (bricks - 1); cut++) {
      List<Integer> towers = new ArrayList<>();
      int height = 1;
      for (int gap = 0; gap < bricks - 1; gap++) {
        if ((cut >> gap & 1) == 1) {
          towers.add(height);                       //@ cut
          height = 1;
        } else {
          height++;
        }
      }
      towers.add(height);
      towers.sort(Collections.reverseOrder());      //@ sort
      if (!found.contains(towers)) {                //@ twice
        found.add(towers);                          //@ keep
      }
    }
    return new ArrayList<>(found);                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <set>
#include <vector>
using namespace std;

vector<vector<int>> towerSets(int bricks) {
  set<vector<int>> found;
  for (int cut = 0; cut < 1 << (bricks - 1); cut++) {
    vector<int> towers = {1};
    for (int gap = 0; gap < bricks - 1; gap++) {
      if (cut >> gap & 1) towers.push_back(1);      //@ cut
      else towers.back()++;
    }
    sort(towers.begin(), towers.end(), greater<int>());   //@ sort
    if (!found.count(towers)) {                     //@ twice
      found.insert(towers);                         //@ keep
    }
  }
  return {found.begin(), found.end()};              //@ end
}
`,
      },
    },
    {
      id: 'never-higher',
      name: 'No tower higher than the one before',
      time: 'O(n · P)', space: 'O(n)',
      growth: false,
      cost: 'P is the number of sets, n the number of bricks. Every branch ends with a set, because a tower of 1 is always possible, and no branch is longer than n. For 30 bricks these are 28,628 choices instead of half a billion rows.',
      idea: [
        'Write each set from the highest tower to the lowest. Then it has just one way to be written, and there is nothing to sort out later.',
        'While you build, this means: the next tower is at most as high as the one before, and it cannot be higher than the bricks that are left. Try all these heights, from large to small.',
        'When no brick is left, note the set. Then take the last tower down again and build it one lower.',
      ],
      right: 'Each set has exactly one order from high to low, and this order never breaks the rule. So it is built, and only once. The branches with a higher tower are other orders of sets that come up elsewhere, so leaving them out loses nothing.',
      use: 'When the order inside a selection does not count: fix one order and build only that. The same thought works for coins, numbers and teams.',
      views: { towers: { type: 'row', label: 'towers', bars: true, index: false }, tree: { type: 'tree', label: 'red: higher ones, only other orders' }, sets: { type: 'set', label: 'sets' } },
      *steps({ bricks }) {
        const towers = [], found = [], way = [0], done = [], cut = [], tree = sprout()
        let saved = 0
        const draw = (at, say, left, look = 'now', fresh = []) => ({ at, say, vars: { left }, towers: { cells: [...towers], tone: { [look]: look === 'good' ? range(0, towers.length) : towers.length ? [towers.length - 1] : [] } }, tree: tree.draw(way, { kept: done, bad: cut, [look]: way.slice(1) }), sets: { cells: found.map(chip), tone: { good: fresh.map(chip) } } })
        yield draw('begin', `${some(bricks, 'brick')}. The first tower can have any height, so begin with the largest, ${bricks}.`, bricks)
        function* build(left, limit, lead) {
          const most = Math.min(left, limit)
          // Without the rule 2 to the power of left − 1 rows would follow here, with it only those that begin low enough
          const lost = range(most + 1, left + 1).reduce((sum, h) => sum + (left === h ? 1 : 2 ** (left - h - 1)), 0)
          if (lost) { cut.push(tree.add(way.at(-1), `>${limit}`, lost)); saved += lost }
          for (let height = most; height > 0; height--) {
            towers.push(height); way.push(tree.add(way.at(-1), height))
            const rest = left - height, back = height < most ? `Take the ${height + 1} down again and build ${height} instead. ` : lead
            const next = Math.min(rest, height), skipped = rest > height ? ` The next may not be higher than ${height}.` : ''
            if (!rest) found.push([...towers])
            yield draw([...(height < most ? ['back'] : []), 'build', ...(rest ? (skipped ? ['limit'] : []) : ['note'])], rest ? `${back}${some(rest, 'brick')} left.${skipped}` : `${back}No brick is left. Note ${sumOf(towers)}.`, rest, rest ? 'now' : 'good', rest ? [] : [[...towers]])
            if (rest) yield* build(rest, height, `Build a tower of ${next}. `)
            towers.pop(); done.push(way.pop())
          }
        }
        yield* build(bricks, bricks, `One tower of ${bricks}. `)
        yield draw('end', `${some(found.length, 'set')}, each built once. ${saved ? `${some(saved, 'row')} with the same towers in another order ${saved === 1 ? 'was' : 'were'} never built, see the numbers with a minus.` : 'There was no other order to leave out.'}`, bricks, 'now', found)
        return found
      },
      code: {
        python: `
def tower_sets(bricks):
    found, towers = [], []

    def build(left, limit):
        if left == 0:
            found.append(towers[:])                 #@ note
            return
        for height in range(min(left, limit), 0, -1):   #@ limit
            towers.append(height)                   #@ build
            build(left - height, height)
            towers.pop()                            #@ back

    build(bricks, bricks)                           #@ begin
    return found                                    #@ end
`,
        js: `
function towerSets(bricks) {
  const found = [], towers = [];

  function build(left, limit) {
    if (left === 0) {
      found.push([...towers]);                      //@ note
      return;
    }
    for (let height = Math.min(left, limit); height > 0; height--) {   //@ limit
      towers.push(height);                          //@ build
      build(left - height, height);
      towers.pop();                                 //@ back
    }
  }

  build(bricks, bricks);                            //@ begin
  return found;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> towerSets(int bricks) {
    List<List<Integer>> found = new ArrayList<>();
    build(bricks, bricks, new ArrayList<>(), found);   //@ begin
    return found;                                   //@ end
  }

  static void build(int left, int limit, List<Integer> towers, List<List<Integer>> found) {
    if (left == 0) {
      found.add(new ArrayList<>(towers));           //@ note
      return;
    }
    for (int height = Math.min(left, limit); height > 0; height--) {   //@ limit
      towers.add(height);                           //@ build
      build(left - height, height, towers, found);
      towers.remove(towers.size() - 1);             //@ back
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void build(int left, int limit, vector<int>& towers, vector<vector<int>>& found) {
  if (left == 0) {
    found.push_back(towers);                        //@ note
    return;
  }
  for (int height = min(left, limit); height > 0; height--) {   //@ limit
    towers.push_back(height);                       //@ build
    build(left - height, height, towers, found);
    towers.pop_back();                              //@ back
  }
}

vector<vector<int>> towerSets(int bricks) {
  vector<vector<int>> found;
  vector<int> towers;
  build(bricks, bricks, towers, found);             //@ begin
  return found;                                     //@ end
}
`,
      },
    },
    {
      id: 'straight-to-the-next',
      name: 'Rebuild only the right end',
      time: 'O(n · P)', space: 'O(n)',
      growth: false,
      cost: 'P is the number of sets, n the number of bricks. From one set to the next only the towers at the right end are touched. Copying a set of up to n numbers into the answer is the larger part of the work.',
      idea: [
        'Keep the towers sorted from high to low and go from each set straight to the next one, like the display of a counter. There is no recursion and nothing to remember but the towers themselves.',
        'Towers of 1 cannot get lower. So look from the right for the first tower that is higher than 1. Take one brick off it, and pick up all the ones to the right of it.',
        'Now some bricks are in your hand. Build towers with them that are as high as allowed, which is as high as the lowered one, and put what is left at the end. That is the next set.',
      ],
      right: 'Read the sets like words, with high towers first. The next word changes the last place that can still go down, by as little as possible, and has the largest end that fits behind it. The method does just that, so it skips nothing. It begins with the largest word, one tower, and ends with the smallest, all ones.',
      use: 'When the sets are to be used one after the other without storing them. It can stop at any set and go on later from there.',
      views: { towers: { type: 'row', label: 'towers', bars: true, index: false }, sets: { type: 'set', label: 'sets' } },
      *steps({ bricks }) {
        const towers = [bricks], found = []
        const draw = (at, say, hand, tone, fresh = []) => ({ at, say, vars: { hand }, towers: { cells: [...towers], tone }, sets: { cells: found.map(chip), tone: { good: fresh.map(chip) } } })
        found.push([...towers])
        yield draw('begin', `All bricks in one tower: ${bricks}. Note this set.`, 0, { now: [0] }, [[...towers]])
        while (towers[0] > 1) {
          let ones = 0
          while (towers.at(-1) === 1) { towers.pop(); ones++ }
          const old = towers.at(-1), low = old - 1, at = towers.length - 1
          towers[at] = low
          let hand = ones + 1
          yield draw(ones ? ['ones', 'lower'] : 'lower', `${ones ? `Pick up the ${ones === 1 ? 'single 1' : `${ones} towers of 1`} at the end. ` : ''}The last tower higher than 1 has ${old}. Take a brick off it. ${some(hand, 'brick')} in the hand.`, hand, { now: [at] })
          const fresh = []
          while (hand) { const height = Math.min(low, hand); fresh.push(height); towers.push(height); hand -= height }
          found.push([...towers])
          yield draw(['refill', 'note'], `Build with them, at most ${low} high: ${list(fresh)}. Note ${sumOf(towers)}.`, 0, { kept: range(0, at + 1), good: range(at + 1, towers.length) }, [[...towers]])
        }
        yield draw('end', `Only towers of 1 are left, and none can get lower. ${some(found.length, 'set')}, all found without a search.`, 0, { kept: range(0, towers.length) }, found)
        return found
      },
      code: {
        python: `
def tower_sets(bricks):
    towers = [bricks]                               #@ begin
    found = [towers[:]]                             #@ begin
    while towers[0] > 1:
        hand = 1
        while towers[-1] == 1:
            towers.pop()                            #@ ones
            hand += 1
        towers[-1] -= 1                             #@ lower
        limit = towers[-1]
        while hand > 0:
            towers.append(min(limit, hand))         #@ refill
            hand -= towers[-1]
        found.append(towers[:])                     #@ note
    return found                                    #@ end
`,
        js: `
function towerSets(bricks) {
  const towers = [bricks];                          //@ begin
  const found = [[...towers]];                      //@ begin
  while (towers[0] > 1) {
    let hand = 1;
    while (towers[towers.length - 1] === 1) {
      towers.pop();                                 //@ ones
      hand++;
    }
    const limit = --towers[towers.length - 1];      //@ lower
    while (hand > 0) {
      const height = Math.min(limit, hand);
      towers.push(height);                          //@ refill
      hand -= height;
    }
    found.push([...towers]);                        //@ note
  }
  return found;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> towerSets(int bricks) {
    List<Integer> towers = new ArrayList<>(List.of(bricks));   //@ begin
    List<List<Integer>> found = new ArrayList<>();
    found.add(new ArrayList<>(towers));             //@ begin
    while (towers.get(0) > 1) {
      int hand = 1;
      while (towers.get(towers.size() - 1) == 1) {
        towers.remove(towers.size() - 1);           //@ ones
        hand++;
      }
      int limit = towers.get(towers.size() - 1) - 1;
      towers.set(towers.size() - 1, limit);         //@ lower
      while (hand > 0) {
        int height = Math.min(limit, hand);
        towers.add(height);                         //@ refill
        hand -= height;
      }
      found.add(new ArrayList<>(towers));           //@ note
    }
    return found;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> towerSets(int bricks) {
  vector<int> towers = {bricks};                    //@ begin
  vector<vector<int>> found = {towers};             //@ begin
  while (towers[0] > 1) {
    int hand = 1;
    while (towers.back() == 1) {
      towers.pop_back();                            //@ ones
      hand++;
    }
    int limit = --towers.back();                    //@ lower
    while (hand > 0) {
      int height = min(limit, hand);
      towers.push_back(height);                     //@ refill
      hand -= height;
    }
    found.push_back(towers);                        //@ note
  }
  return found;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lists every order of the same towers',
      js: `
function towerSets(bricks) {
  const found = [];
  const build = (left, towers) => { if (!left) found.push(towers); for (let h = left; h > 0; h--) build(left - h, [...towers, h]); };
  build(bricks, []);
  return found;
}
`,
    },
    {
      name: 'Never builds two towers of the same height',
      js: `
function towerSets(bricks) {
  const found = [];
  const build = (left, limit, towers) => { if (!left) found.push(towers); for (let h = Math.min(left, limit); h > 0; h--) build(left - h, h - 1, [...towers, h]); };
  build(bricks, bricks, []);
  return found;
}
`,
    },
    {
      name: 'Forgets the single tower',
      js: `
function towerSets(bricks) {
  const found = [];
  const build = (left, limit, towers) => { if (!left) found.push(towers); for (let h = Math.min(left, limit); h > 0; h--) build(left - h, h, [...towers, h]); };
  build(bricks, Math.max(1, bricks - 1), []);
  return found;
}
`,
    },
    {
      name: 'Rebuilds with towers of 1 only',
      js: `
function towerSets(bricks) {
  const towers = [bricks], found = [[bricks]];
  while (towers[0] > 1) {
    let i = towers.length - 1;
    while (towers[i] === 1) i--;
    towers[i]--;
    towers.push(1);
    found.push([...towers]);
  }
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting orders', text: 'Trying every height for every tower gives 3, 2 and also 2, 3. The rule that no tower is higher than the one before keeps just one of them.', wrong: 'Lists every order of the same towers', shows: { bricks: 3 } },
    { title: 'Asking for lower instead of not higher', text: 'The next tower may be as high as the one before. If it has to be lower, sets such as 2, 2, 1 are missing.', wrong: 'Never builds two towers of the same height', shows: { bricks: 4 } },
    { title: 'Leaving out one tower', text: 'All bricks on top of each other are a set too, with only one number in it. A loop that ends one too early forgets it.', wrong: 'Forgets the single tower', shows: { bricks: 2 } },
    { title: 'Rebuilding too low', text: 'After lowering a tower, the free bricks have to go into the highest towers allowed. If they become ones at once, 3, 2 is skipped on the way from 4, 1 to 3, 1, 1.', wrong: 'Rebuilds with towers of 1 only', shows: { bricks: 5 } },
  ],
  questions: [
    { q: 'How many sets are there for larger numbers?', a: '42 for 10 bricks, 627 for 20 and 5,604 for 30. For 100 bricks there are 190,569,292. Nobody lists those, but a table counts them in a moment, because counting does not need the sets themselves.' },
    { q: 'Why does the search with the rule never end in vain?', a: 'Because a tower of 1 is always allowed: it is not higher than any other, and it needs only one brick. So every beginning can be finished, and every branch brings at least one set.' },
    { q: 'Is this the same as paying an amount with coins?', a: 'Yes, with a coin for every value from 1 to n. With only a few values some beginnings cannot be finished, and then one has to look for ways to notice that early.' },
    { q: 'What if at most k towers are allowed?', a: 'Then carry the number of towers along and turn round when the bricks left are more than the free places times the height limit. Without this check many branches would end in vain.' },
  ],
  related: ['numbers-that-add-up-to-a-target', 'next-larger-arrangement', 'all-groups-of-k-numbers', 'all-selections-of-a-list'],
}
