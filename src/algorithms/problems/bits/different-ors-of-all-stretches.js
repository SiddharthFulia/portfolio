const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const widthOf = (houses) => Math.max(3, Math.max(...houses).toString(2).length)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const stretch = (a, b) => (a === b ? `House ${a} alone` : b === a + 1 ? `The houses ${a} and ${b}` : `The houses ${a} to ${b}`)
const ones = (x, width, r) => bitsOf(x, width).flatMap((b, c) => (b ? [[r, c]] : []))

export default {
  rank: 633,
  title: 'Different ORs of all stretches',
  also: ['bitwise ors of subarrays', 'number of distinct subarray ors', 'distinct or values of subarrays'],
  level: 'medium',
  tags: ['bit tricks', 'hash set', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'Combine every run of neighbours in a list with OR, and count how many different numbers come out.',

  task: [
    'The people in a street lend each other their tools. A saw is worth 1, a ladder 2, a drill 4, the next tool 8 and so on. For each house, `houses` holds the sum of the tools that are kept there.',
    'Some houses side by side, one or more, put their tools together. Then they have every tool that at least one of them has, and a tool that is there twice counts once. In numbers that is OR, written `|`. How many different collections can come up in this way? Take every stretch of neighbours, and return how many different numbers there are. A house without tools has the collection 0, and that counts too.',
  ],
  call: {
    name: 'differentCollections',
    takes: { houses: { type: 'int[]', label: 'Tools of the houses', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 6 } },
    gives: 'int',
  },
  examples: [
    { in: { houses: [8, 1, 3, 4, 1] }, out: 9, why: 'The 15 stretches give 1, 3, 4, 5, 7, 8, 9, 11 and 15, some of them several times. A collection of 12 would need house 0 and house 3 without the ones in between.' },
    { in: { houses: [6, 6, 6] }, out: 1, why: 'Everybody has the same two tools, so every stretch has just these two.' },
    { in: { houses: [2, 0, 2, 5] }, out: 4, why: '2, 0, 5 and 7. The empty collection of house 1 counts as well.' },
  ],
  limits: [
    { is: '1 to 50,000 houses', so: 'That makes up to 1.25 billion stretches. Look for a reason why most of them bring nothing new.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'These are at most 30 tools. So a collection can grow at most 30 times before it holds all of them.' },
  ],
  time: 1500,
  hints: [
    'Take the stretches that end at the last house, and let their start move to the left, house by house. What can happen to the collection, and what can never happen?',
    'A collection never loses a tool when a house joins. If there are 30 tools, how many different collections can end at the same house?',
    'Suppose you know the different collections that end at house 3. How do you get those that end at house 4, without looking at the houses again?',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'one row for each house, 1 is a tool it has' } },
    *steps({ houses }) {
      const draw = (say, places = [], sum = null, look = 'now') => ({ say, bits: { rows: [...houses.map((x) => bitsOf(x, 4)), sum === null ? ['', '', '', ''] : bitsOf(sum, 4)], top: worthOf(4), left: [...houses.map((_, i) => `house ${i}`), 'together'], tone: { [look]: [...places.flatMap((r) => ones(houses[r], 4, r)), ...ones(sum ?? 0, 4, 5)] } } })
      yield draw('Five houses stand in a row. House 0 has only the tool worth 8. House 2 has two tools, worth 2 and 1, so its number is 3.', [0, 2])
      yield draw('The houses 1 to 3 put their tools together: 4, 2 and 1. That makes the collection 7.', [1, 2, 3], 7, 'good')
      yield draw('The houses 2 to 4 have 7 as well. That is the same collection, so it counts only once.', [2, 3, 4], 7, 'pair')
      yield draw('8 and 4 alone would be 12. But the houses 1 and 2 stand between them, and a stretch has no gaps. So 12 does not count.', [0, 3], 12, 'bad')
      yield draw('All stretches together give 1, 3, 4, 5, 7, 8, 9, 11 and 15. Return 9, the number of different collections.')
    },
  },
  hidden: [
    { name: 'A single house', in: { houses: [5] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Nobody has a tool', in: { houses: [0, 0, 0] }, breaks: 'Code that counts the collections of each house and adds them up.', catches: ['Counts the collections of each house and adds them up'] },
    { name: 'One tool each', in: { houses: [1, 2, 4, 8, 16] }, breaks: 'Code that combines any houses, not only neighbours.', catches: ['Combines any houses, not only neighbours'] },
    { name: 'The first house has everything', in: { houses: [15, 1, 2, 4, 8] }, breaks: 'Code that adds the numbers instead of using OR.', catches: ['Combines any houses, not only neighbours', 'Adds the numbers instead of using OR', 'Counts the collections of each house and adds them up'] },
    { name: 'The last house has everything', in: { houses: [8, 4, 2, 1, 15] }, breaks: 'Code that combines any houses, not only neighbours.', catches: ['Combines any houses, not only neighbours', 'Adds the numbers instead of using OR', 'Counts the collections of each house and adds them up'] },
    { name: 'An empty house in between', in: { houses: [4, 0, 1, 0, 2] }, breaks: 'Code that stops as soon as a collection is known.', catches: ['Combines any houses, not only neighbours', 'Counts the collections of each house and adds them up', 'Stops as soon as a collection is known'] },
    { name: 'Two tools in turn', in: { houses: [1, 2, 1, 2, 1, 2] }, breaks: 'Code that adds the numbers instead of using OR, or that counts the collections of each house and adds them up.', catches: ['Adds the numbers instead of using OR', 'Counts the collections of each house and adds them up'] },
    { name: 'The largest numbers', in: { houses: [1000000000, 536870912, 1, 999999999] }, breaks: 'Code that stops as soon as a collection is known, or that adds the numbers instead of using OR.', catches: ['Adds the numbers instead of using OR', 'Counts the collections of each house and adds them up', 'Stops as soon as a collection is known'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Try every start with every end” runs out of time here.', catches: ['every-stretch', 'Counts the collections of each house and adds them up', 'Stops as soon as a collection is known'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every start with every end” runs out of time here.', catches: ['every-stretch', 'Counts the collections of each house and adds them up', 'Stops as soon as a collection is known'] },
  ],
  random: (r, n) => ({ houses: n ? range(0, n).map(() => (1 << r.int(0, 29)) | (r.chance(0.3) ? 1 << r.int(0, 28) : 0)) : range(0, r.int(1, 6)).map(() => (r.chance(0.5) ? 2 ** r.int(0, 3) : r.int(0, 15))) }),
  // One tool each, and the same one comes back only after 30 houses
  worst: (n) => ({ houses: range(0, n).map((i) => 1 << ((i * 7 + Math.floor(i / 30)) % 30)) }),

  approaches: [
    {
      id: 'every-stretch',
      name: 'Try every start with every end',
      time: 'O(n²)', space: 'O(n · b)',
      cost: 'n · (n + 1) / 2 stretches with one `|` for each. The set of collections has at most n · (b + 1) entries, where b is the number of tools.',
      idea: [
        'Take each house as the start. Let the stretch grow to the right, house by house, and add the tools of each new house with `|`.',
        'Put every collection into a set. A set keeps equal values only once, so at the end its size is the answer.',
      ],
      right: 'Every stretch has one start and one end, and both loops together go through all such pairs. The collection of a longer stretch comes from the one before and the new house, so it is always up to date.',
      use: 'For up to a few thousand houses, or to check the faster ways.',
      views: { bits: { type: 'grid', label: 'the houses, and what a stretch has together' }, found: { type: 'set', label: 'different collections' } },
      *steps({ houses }) {
        const width = widthOf(houses), n = houses.length, found = new Set()
        const draw = (at, say, places, sum, vars) => ({ at, say, vars, bits: { rows: [...houses.map((x) => bitsOf(x, width)), sum === null ? Array(width).fill('') : bitsOf(sum, width)], top: worthOf(width), left: [...houses.map((_, i) => `house ${i}`), 'together'], tone: sum === null ? {} : { gone: range(0, n).filter((r) => !places.includes(r)).flatMap((r) => range(0, width).map((c) => [r, c])), now: places.flatMap((r) => ones(houses[r], width, r)), good: ones(sum, width, n) } }, found: { cells: found, tone: { good: sum === null ? [] : [sum] } } })
        yield draw('begin', `No collection has been found yet. Try every stretch of the ${count(n, 'house')}.`, [], null, {})
        for (let start = 0; start < n; start++) {
          let tools = 0
          for (let end = start; end < n; end++) {
            tools |= houses[end]
            const known = found.has(tools)
            found.add(tools)
            yield draw('grow', `${stretch(start, end)} ${start === end ? 'has' : 'have'} ${tools}. ${known ? 'This collection is known already.' : `That is new, so there ${found.size === 1 ? 'is 1 collection' : `are ${found.size} collections`} now.`}`, range(start, end + 1), tools, { start, end, tools })
          }
        }
        yield draw('done', `Every stretch was tried. The set has ${count(found.size, 'entry').replace('entrys', 'entries')}, and that is the answer.`, [], null, {})
        return found.size
      },
      code: {
        python: `
def different_collections(houses):
    found = set()                                #@ begin
    for start in range(len(houses)):
        tools = 0
        for end in range(start, len(houses)):
            tools |= houses[end]                 #@ grow
            found.add(tools)                     #@ grow
    return len(found)                            #@ done
`,
        js: `
function differentCollections(houses) {
  const found = new Set();                       //@ begin
  for (let start = 0; start < houses.length; start++) {
    let tools = 0;
    for (let end = start; end < houses.length; end++) {
      tools |= houses[end];                      //@ grow
      found.add(tools);                          //@ grow
    }
  }
  return found.size;                             //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int differentCollections(int[] houses) {
    Set<Integer> found = new HashSet<>();        //@ begin
    for (int start = 0; start < houses.length; start++) {
      int tools = 0;
      for (int end = start; end < houses.length; end++) {
        tools |= houses[end];                    //@ grow
        found.add(tools);                        //@ grow
      }
    }
    return found.size();                         //@ done
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int differentCollections(const vector<int>& houses) {
  unordered_set<int> found;                      //@ begin
  for (size_t start = 0; start < houses.size(); start++) {
    int tools = 0;
    for (size_t end = start; end < houses.size(); end++) {
      tools |= houses[end];                      //@ grow
      found.insert(tools);                       //@ grow
    }
  }
  return found.size();                           //@ done
}
`,
      },
    },
    {
      id: 'walk-left-until-nothing-changes',
      name: 'Walk to the left until nothing changes',
      time: 'O(n · b)', space: 'O(n · b)', growth: false,
      cost: 'b is the number of tools, 30 here. Each step to the left gives at least one new tool to an entry, and an entry can get at most b of them. Added to this comes one last look for each house.',
      idea: [
        'Keep a list `together`. For each start it holds the collection from there up to the newest house.',
        'When a house joins, walk from it to the left and add its tools to every entry. As soon as an entry has all of these tools already, stop. Everything further left has them too.',
      ],
      right: 'The entry further left stands for a longer stretch that contains the shorter one. So it has at least the same tools. If the newest house brings nothing new to an entry, it brings nothing new to any entry further left either. These collections do not change, and they were found before.',
      use: 'When you already have the two loops. It is the same program with one line more, the line that stops.',
      views: { bits: { type: 'grid', label: 'from each start up to the newest house' }, found: { type: 'set', label: 'different collections' } },
      *steps({ houses }) {
        const width = widthOf(houses), n = houses.length, found = new Set(), together = [], line = (r) => range(0, width).map((c) => [r, c])
        const draw = (at, say, vars, tone, look) => ({ at, say, vars, bits: { rows: range(0, n).map((r) => (r < together.length ? bitsOf(together[r], width) : Array(width).fill(''))), top: worthOf(width), left: range(0, n).map((i) => `from ${i}`), tone }, found: { cells: found, tone: { good: look } } })
        yield draw('begin', `The houses come one by one. Row “from 0” will show what all houses from 0 up to the newest one have together.`, {}, {}, [])
        for (let end = 0; end < n; end++) {
          const house = houses[end], was = found.has(house)
          together.push(house)
          found.add(house)
          yield draw('alone', `House ${end} joins with ${house}. Alone it has the collection ${house}${was ? ', which is known already.' : ', and that is new.'}`, { end }, { now: line(end) }, [house])
          for (let start = end - 1; start >= 0; start--) {
            const more = together[start] | house, fresh = more & ~together[start]
            if (!fresh) {
              yield draw('stop', house ? `The row from ${start} has all of these tools already. ${start > 1 ? `The ${start} rows above have them too, so stop here.` : start ? 'The row above has them too, so stop here.' : 'So stop here.'}` : 'A house without tools changes nothing, so stop here.', { end, start }, { now: line(end), kept: range(0, start + 1).flatMap(line) }, [])
              break
            }
            const known = found.has(more)
            together[start] = more
            found.add(more)
            yield draw('grow', `One row up: from ${start} to ${end} they now have ${more}. ${known ? 'This collection is known.' : `That is new, number ${found.size}.`}`, { end, start }, { now: line(end), good: ones(fresh, width, start) }, [more])
          }
        }
        yield draw('done', `All houses have joined. ${found.size === 1 ? 'There is only 1 collection.' : `${found.size} different collections have come up.`}`, {}, {}, [...found])
        return found.size
      },
      code: {
        python: `
def different_collections(houses):
    together = []                                #@ begin
    found = set()
    for end, house in enumerate(houses):
        together.append(house)                   #@ alone
        found.add(house)                         #@ alone
        for start in range(end - 1, -1, -1):
            more = together[start] | house
            if more == together[start]:
                break                            #@ stop
            together[start] = more               #@ grow
            found.add(more)                      #@ grow
    return len(found)                            #@ done
`,
        js: `
function differentCollections(houses) {
  const together = [];                           //@ begin
  const found = new Set();
  for (let end = 0; end < houses.length; end++) {
    together.push(houses[end]);                  //@ alone
    found.add(houses[end]);                      //@ alone
    for (let start = end - 1; start >= 0; start--) {
      const more = together[start] | houses[end];
      if (more === together[start]) break;       //@ stop
      together[start] = more;                    //@ grow
      found.add(more);                           //@ grow
    }
  }
  return found.size;                             //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int differentCollections(int[] houses) {
    int[] together = new int[houses.length];     //@ begin
    Set<Integer> found = new HashSet<>();
    for (int end = 0; end < houses.length; end++) {
      together[end] = houses[end];               //@ alone
      found.add(houses[end]);                    //@ alone
      for (int start = end - 1; start >= 0; start--) {
        int more = together[start] | houses[end];
        if (more == together[start]) break;      //@ stop
        together[start] = more;                  //@ grow
        found.add(more);                         //@ grow
      }
    }
    return found.size();                         //@ done
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int differentCollections(const vector<int>& houses) {
  vector<int> together;                          //@ begin
  unordered_set<int> found;
  for (int end = 0; end < (int)houses.size(); end++) {
    together.push_back(houses[end]);             //@ alone
    found.insert(houses[end]);                   //@ alone
    for (int start = end - 1; start >= 0; start--) {
      int more = together[start] | houses[end];
      if (more == together[start]) break;        //@ stop
      together[start] = more;                    //@ grow
      found.insert(more);                        //@ grow
    }
  }
  return found.size();                           //@ done
}
`,
      },
    },
    {
      id: 'collections-that-end-here',
      name: 'Keep only the different collections that end here',
      time: 'O(n · b)', space: 'O(n · b)', growth: false,
      cost: 'b is the number of tools, 30 here. For each house there are at most b + 1 different collections to go through. The memory is for the set of all collections that were found.',
      idea: [
        'For each house, look only at the stretches that end there. Beginning with the house alone, each further house to the left can only add tools, never take one away. With 30 tools that can happen 30 times, so at most 31 different collections end at the same house, however long the street is.',
        'And they need not be put together from the start: take those that ended one house earlier, add the tools of the new house to each, and put the house alone in front. Equal ones stand side by side, so comparing with the last one is enough to keep each only once.',
      ],
      right: 'A stretch that ends here is either the house alone, or a stretch that ended one house earlier and now gets longer. Two stretches with equal collections stay equal whatever is added, so one of them is enough. That way no collection is lost, and all of them go into the set.',
      use: 'As the usual answer. The list of values that end here also helps with other questions, for instance how many stretches have a given OR.',
      views: { houses: { type: 'row', label: 'the houses' }, bits: { type: 'grid', label: 'the collections that end here' }, found: { type: 'set', label: 'different collections' } },
      *steps({ houses }) {
        const width = widthOf(houses), found = new Set(), line = (r) => range(0, width).map((c) => [r, c])
        // The most rows that any house needs
        let high = 1
        { let list = []; for (const x of houses) { const all = [x, ...list.map((y) => y | x)]; high = Math.max(high, all.length); list = [...new Set(all)] } }
        let ending = []
        const draw = (at, say, i, rows, tone, look) => ({ at, say, vars: {}, houses: { cells: houses, at: i === null ? {} : { house: i }, tone: i === null ? {} : { kept: range(0, i), now: [i] } }, bits: { rows: range(0, high).map((r) => (r < rows.length ? bitsOf(rows[r], width) : Array(width).fill(''))), top: worthOf(width), left: range(0, high).map((r) => (r < rows.length ? rows[r] : '')), tone }, found: { cells: found, tone: { good: look } } })
        yield draw('begin', 'Go from house to house. For each one, list the different collections of all stretches that end there.', null, [], {}, [])
        for (const [i, house] of houses.entries()) {
          const all = [house, ...ending.map((x) => x | house)], same = range(1, all.length).filter((r) => all[r] === all[r - 1])
          if (ending.length) yield draw(['alone', 'join'], `House ${i} has ${house}. It stands alone in the first row, and its tools go to the ${ending.length === 1 ? 'one collection' : `${ending.length} collections`} that ended at house ${i - 1}.`, i, all, { now: [...line(0), ...ending.flatMap((x, k) => ones(house & ~x, width, k + 1))] }, [])
          else yield draw('alone', `House ${i} has ${house}. No stretch ended before it, so there is only the house alone.`, i, all, { now: line(0) }, [])
          ending = all.filter((_, r) => !same.includes(r))
          const fresh = [...new Set(ending)].filter((x) => !found.has(x))
          ending.forEach((x) => found.add(x))
          yield draw('note', `${same.length ? `${same.length === 1 ? 'One row is' : `${same.length} rows are`} the same as the row above and can go. ` : ending.length > 1 ? 'From row to row only ones are added, none goes away. ' : ''}${fresh.length ? `New: ${listed(fresh)}.` : 'Nothing here is new.'} That makes ${found.size} so far.`, i, all, { gone: same.flatMap(line), pair: all.flatMap((x, r) => (same.includes(r) ? [] : ones(x, width, r))) }, fresh)
        }
        yield { at: 'done', say: `All houses are done. The answer is ${found.size}.`, found: { cells: found, tone: { good: [...found] } } }
        return found.size
      },
      code: {
        python: `
def different_collections(houses):
    found = set()                                #@ begin
    ending = []
    for house in houses:
        longer = [house]                         #@ alone
        for tools in ending:
            if tools | house != longer[-1]:      #@ join
                longer.append(tools | house)
        ending = longer
        found.update(ending)                     #@ note
    return len(found)                            #@ done
`,
        js: `
function differentCollections(houses) {
  const found = new Set();                       //@ begin
  let ending = [];
  for (const house of houses) {
    const longer = [house];                      //@ alone
    for (const tools of ending) {
      const more = tools | house;                //@ join
      if (more !== longer[longer.length - 1]) longer.push(more);
    }
    ending = longer;
    for (const tools of ending) found.add(tools);   //@ note
  }
  return found.size;                             //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int differentCollections(int[] houses) {
    Set<Integer> found = new HashSet<>();        //@ begin
    List<Integer> ending = new ArrayList<>();
    for (int house : houses) {
      List<Integer> longer = new ArrayList<>();
      longer.add(house);                         //@ alone
      for (int tools : ending) {
        int more = tools | house;                //@ join
        if (more != longer.get(longer.size() - 1)) longer.add(more);
      }
      ending = longer;
      found.addAll(ending);                      //@ note
    }
    return found.size();                         //@ done
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int differentCollections(const vector<int>& houses) {
  unordered_set<int> found;                      //@ begin
  vector<int> ending;
  for (int house : houses) {
    vector<int> longer = {house};                //@ alone
    for (int tools : ending) {
      int more = tools | house;                  //@ join
      if (more != longer.back()) longer.push_back(more);
    }
    ending = longer;
    found.insert(ending.begin(), ending.end());  //@ note
  }
  return found.size();                           //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Combines any houses, not only neighbours',
      js: `
function differentCollections(houses) {
  let found = new Set();
  for (const house of houses) {
    const next = new Set(found).add(house);
    for (const tools of found) next.add(tools | house);
    found = next;
  }
  return found.size;
}
`,
    },
    {
      name: 'Adds the numbers instead of using OR',
      js: `
function differentCollections(houses) {
  const found = new Set();
  for (let start = 0; start < houses.length; start++) {
    let tools = 0;
    for (let end = start; end < houses.length; end++) {
      tools += houses[end];
      found.add(tools);
    }
  }
  return found.size;
}
`,
    },
    {
      name: 'Counts the collections of each house and adds them up',
      js: `
function differentCollections(houses) {
  let ending = [], total = 0;
  for (const house of houses) {
    ending = [...new Set([house, ...ending.map((tools) => tools | house)])];
    total += ending.length;
  }
  return total;
}
`,
    },
    {
      name: 'Stops as soon as a collection is known',
      js: `
function differentCollections(houses) {
  const found = new Set();
  for (let end = 0; end < houses.length; end++) {
    let tools = 0;
    for (let start = end; start >= 0; start--) {
      tools |= houses[start];
      if (found.has(tools)) break;
      found.add(tools);
    }
  }
  return found.size;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out houses in the middle', text: 'A stretch has no gaps. With 1, 2 and 4 the collection 5 would need the first and the last house without the ladder between them.', wrong: 'Combines any houses, not only neighbours', shows: { houses: [1, 2, 4] } },
    { title: 'Using a plus', text: 'Two houses with a saw have a saw together, not a ladder. `1 + 1` is 2, but `1 | 1` is 1.', wrong: 'Adds the numbers instead of using OR', shows: { houses: [1, 1] } },
    { title: 'Counting the same collection for several houses', text: 'At each house only the collections that end there are different from each other. The next house may have the same ones again. So put them all into one set, and count at the very end.', wrong: 'Counts the collections of each house and adds them up', shows: { houses: [3, 3] } },
    { title: 'Stopping at a collection that is known', text: 'You may stop when the collection of a stretch does not change any more. That it came up somewhere else says nothing about the stretches further left. With 1, 2, 4, 1 the last house alone is known, and whoever stops there never finds the 5 of the last two houses.', wrong: 'Stops as soon as a collection is known', shows: { houses: [1, 2, 4, 1] } },
  ],
  questions: [
    { q: 'How many different collections can there be at most?', a: 'At each house at most one for the house alone and one more for each tool that is added on the way to the left. So with n houses and b tools it is never more than n · (b + 1), while the number of stretches grows with n².' },
    { q: 'Does the same idea work for AND?', a: 'Yes, the other way round: with every house further left, ones can only turn into zeros. Again at most b + 1 different values end at each place. For the greatest common divisor it is similar, because each change makes it at most half as large.' },
    { q: 'And for XOR?', a: 'No. With XOR a lamp that is on can go off again, so nothing keeps the number of values small. There may be really as many different ones as there are stretches.' },
    { q: 'Why do equal collections always stand side by side in the list?', a: 'Because the list goes from the shortest stretch to the longest, and each entry has all tools of the one before. If two entries are the same, everything between them has to be the same as well.' },
    { q: 'How do I count the stretches that have one certain collection?', a: 'Keep a number beside each entry of the list: how many starts it stands for. When equal entries are merged, add their numbers. At every house, look whether the wanted value is in the list, and add its number.' },
  ],
  related: ['count-stretches-with-given-xor', 'and-of-a-whole-range', 'two-words-without-common-letters'],
}
