const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const placesOf = (list, x) => range(0, list.length).filter((i) => list[i] === x)
const and = (list) => list.join(', ').replace(/, ([^,]*)$/, ' and $1')
const a = (x) => (/^(8|11|18|8\d)$/.test(x) ? `an ${x}` : `a ${x}`)
const told = (found) => (found.length ? `${found.length === 1 ? 'The only favourite is' : 'The favourites are'} ${and(found)}` : 'There is no favourite')

export default {
  rank: 674,
  title: 'Values that fill more than a third',
  known: ['Misra-Gries summary', 'Boyer-Moore majority vote'],
  also: ['majority element ii', 'elements that appear more than n/3 times', 'heavy hitters'],
  level: 'medium',
  sections: ['hashing', 'greedy'],
  tags: ['counting', 'hash map', 'sorting'],
  topics: ['arrays', 'hash-tables'],
  about: 'Find every value that takes up more than a third of the places in a list, with only a few variables.',

  task: [
    'An ice cream van sells many flavours, and each one has a number. `scoops[i]` is the flavour of scoop `i` that was sold today.',
    'A flavour is a favourite if it makes up more than a third of all scoops. Exactly a third is not enough: with 9 scoops it takes 4.',
    'Return the numbers of all favourites, from small to large. There may be none.',
  ],
  call: {
    name: 'favourites',
    takes: { scoops: { type: 'int[]', label: 'Flavours', min: 1, max: 1000000, least: 1, upTo: 50000, most: 9 } },
    gives: 'int[]',
  },
  examples: [
    { in: { scoops: [2, 5, 6, 2, 3, 2, 5, 2, 5] }, out: [2], why: 'Flavour 2 has 4 of the 9 scoops. Flavour 5 has 3 of 9, and that is a third, not more.' },
    { in: { scoops: [7, 4, 7, 9, 4, 4, 7, 1] }, out: [4, 7], why: 'Both have 3 of 8 scoops, and a third of 8 is less than 3. The smaller number comes first.' },
    { in: { scoops: [3, 8, 5] }, out: [], why: 'Three flavours share the day evenly. Each has exactly a third.' },
    { in: { scoops: [9, 6] }, out: [6, 9], why: 'With two scoops each one is half of the sales, so both are favourites.' },
  ],
  limits: [
    { is: '1 to 50,000 scoops', so: 'Counting the whole list again for each scoop would be 2.5 billion comparisons.' },
    { is: 'Flavours from 1 to 1,000,000', so: 'There can be as many flavours as scoops, so counting them all takes as much memory as the list.' },
  ],
  hints: [
    'How many favourites can there be at the same time? Try to make a list of 9 scoops with three of them.',
    'Take three scoops of three different flavours out of the list. What happens to a flavour that had more than a third before?',
    'Two flavours may wait, each with a counter. A third one that belongs to neither takes one of each along, and all three leave. Who is left over at the end has to be counted once more.',
  ],
  asks: {
    views: { scoops: { type: 'row', label: 'flavour of each scoop' } },
    *steps({ scoops }) {
      const draw = (say, tone = {}) => ({ say, scoops: { cells: scoops, tone } })
      yield draw('Nine scoops were sold today. Each number is a flavour.')
      yield draw('Flavour 2 was sold 4 times. A third of 9 is 3, and 4 is more. So 2 is a favourite.', { good: [0, 3, 5, 7] })
      yield draw('Flavour 5 was sold 3 times. That is exactly a third, not more. It does not count.', { bad: [1, 6, 8] })
      yield draw('Flavours 6 and 3 were sold once each, far too seldom.', { bad: [2, 4] })
      yield draw('The answer is a list of all favourites, from small to large. Here it holds only the 2.', { good: [0, 3, 5, 7] })
    },
  },
  hidden: [
    { name: 'One scoop', in: { scoops: [4] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'The same flavour all day', in: { scoops: [5, 5, 5, 5] }, breaks: 'Code that looks for a free seat before the own one.', catches: ['Looks for a free seat before the own one'] },
    { name: 'Four flavours, once each', in: { scoops: [1, 2, 3, 4] }, breaks: 'Code that returns who is left over, without counting again.', catches: ['Returns who is left over, without counting again'] },
    { name: 'Two of six is a third', in: { scoops: [1, 1, 2, 2, 3, 3] }, breaks: 'Code that lets exactly a third count.', catches: ['Lets exactly a third count'] },
    { name: 'The first and the last scoop', in: { scoops: [1, 2, 3, 5, 1] }, breaks: 'Code that returns who is left over, without counting again.', catches: ['Returns who is left over, without counting again'] },
    { name: 'Two favourites, the larger one first', in: { scoops: [10, 10, 9, 9, 10, 9, 5] }, breaks: 'Code that has only one seat.', catches: ['Has only one seat'] },
    { name: 'Two pairs behind a single one', in: { scoops: [4, 1, 1, 2, 2] }, breaks: 'Code that has only one seat.', catches: ['Has only one seat'] },
    { name: 'A pair with others in between', in: { scoops: [4, 2, 3, 2, 5] }, breaks: 'Code that has only one seat.', catches: ['Returns who is left over, without counting again', 'Has only one seat'] },
    { name: 'A favourite that comes late', in: { scoops: [1, 2, 3, 4, 7, 7, 7] }, breaks: 'Code that returns who is left over, without counting again.', catches: ['Returns who is left over, without counting again'] },
    { name: 'The largest number', in: { scoops: [1000000, 1, 1000000] }, breaks: 'Code that lets exactly a third count.', catches: ['Returns who is left over, without counting again', 'Lets exactly a third count'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Count the scoops of each flavour” runs out of time here in some languages.', catches: ['count-each: js, python', 'Returns who is left over, without counting again', 'Has only one seat'], near: ['count-each: java, cpp'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Count the scoops of each flavour” runs out of time here in Python.', catches: ['count-each: python', 'Returns who is left over, without counting again'], near: ['count-each: js, java, cpp'] },
  ],
  random(r, n = r.int(1, 9)) {
    const third = Math.floor(n / 3), [x, y, z] = [r.int(1, 9), r.int(1, 9), r.int(1, 1000000)]
    const first = Math.min(n, third + r.int(0, 1)), second = Math.min(n - first, third + r.int(0, 1) - (r.chance(0.3) ? 1 : 0))
    return { scoops: r.shuffle([...Array(first).fill(x), ...Array(Math.max(0, second)).fill(y), ...r.list(n - first - Math.max(0, second), () => (n > 9 ? (r.chance(0.5) ? r.int(1, 1000000) : z) : r.int(1, 9)))]) }
  },
  worst: (n) => ({ scoops: range(1, n + 1) }),

  approaches: [
    {
      id: 'count-each',
      name: 'Count the scoops of each flavour',
      time: 'O(n²)', space: 'O(1)',
      cost: 'If all flavours are different, the whole list is counted n times. The two answers need no memory worth naming.',
      idea: 'Go through the scoops. For each one, count how often its flavour stands in the whole list. If that is more than a third, write it down, unless you have it already. To avoid fractions, compare three times the count with the number of scoops.',
      right: 'Every flavour that was sold comes up at least once in the outer loop, and then its count is complete. So every favourite is found, and nothing else is written down.',
      use: 'For short lists, and to check the other ways.',
      views: { scoops: { type: 'row', label: 'flavour of each scoop' }, found: { type: 'items', label: 'favourites' } },
      *steps({ scoops }) {
        const n = scoops.length, found = []
        yield { at: 'begin', say: `${n} scoops. A favourite needs more than ${n % 3 ? `${n} / 3` : n / 3}, so at least ${Math.floor(n / 3) + 1}.`, vars: { n }, scoops: { cells: scoops }, found: { cells: [] } }
        for (let i = 0; i < n; i++) {
          const x = scoops[i], places = placesOf(scoops, x), count = places.length, much = 3 * count > n, known = found.includes(x)
          if (much && !known) found.push(x)
          yield {
            at: much && !known ? ['count', 'keep'] : 'count',
            say: `Flavour ${x} has ${count} of ${n} scoops. 3 · ${count} = ${3 * count} is ${much ? `more than ${n}. ${known ? 'It is written down already.' : 'A favourite.'}` : 3 * count === n ? `just ${n}, not more. No favourite.` : `less than ${n}. No favourite.`}`,
            vars: { count },
            scoops: { cells: scoops, at: { i }, tone: { [much ? 'good' : 'bad']: places } }, found: { cells: found, tone: much ? { good: [found.indexOf(x)] } : {} },
          }
        }
        const answer = [...found].sort((p, q) => p - q)
        yield { at: 'end', say: `${told(answer)}.`, vars: {}, scoops: { cells: scoops }, found: { cells: answer } }
        return answer
      },
      code: {
        python: `
def favourites(scoops):
    n = len(scoops)                       #@ begin
    found = []                            #@ begin
    for flavour in scoops:
        count = scoops.count(flavour)     #@ count
        if 3 * count > n and flavour not in found:   #@ count
            found.append(flavour)         #@ keep
    return sorted(found)                  #@ end
`,
        js: `
function favourites(scoops) {
  const n = scoops.length, found = [];       //@ begin
  for (const flavour of scoops) {
    let count = 0;
    for (let i = 0; i < n; i++) {
      if (scoops[i] === flavour) {
        count++;                             //@ count
      }
    }
    if (3 * count > n && !found.includes(flavour)) {   //@ count
      found.push(flavour);                   //@ keep
    }
  }
  return found.sort((x, y) => x - y);        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] favourites(int[] scoops) {
    int n = scoops.length;                      //@ begin
    List<Integer> found = new ArrayList<>();    //@ begin
    for (int flavour : scoops) {
      int count = 0;
      for (int other : scoops) {
        if (other == flavour) count++;          //@ count
      }
      if (3 * count > n && !found.contains(flavour)) {   //@ count
        found.add(flavour);                     //@ keep
      }
    }
    Collections.sort(found);                    //@ end
    return found.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> favourites(const vector<int>& scoops) {
  int n = scoops.size();                        //@ begin
  vector<int> found;                            //@ begin
  for (int flavour : scoops) {
    int count = 0;
    for (int other : scoops) {
      if (other == flavour) count++;            //@ count
    }
    bool known = find(found.begin(), found.end(), flavour) != found.end();
    if (3 * count > n && !known) {              //@ count
      found.push_back(flavour);                 //@ keep
    }
  }
  sort(found.begin(), found.end());             //@ end
  return found;                                 //@ end
}
`,
      },
    },
    {
      id: 'tally-in-a-map',
      name: 'Keep a tally of all flavours',
      time: 'O(n)', space: 'O(n)',
      cost: 'One entry in the map is raised for each scoop. With many flavours the map gets as large as the list.',
      idea: 'Do it like the seller with pen and paper: one line for each flavour, one stroke for each scoop. A hash map is this sheet. When all scoops are through, go over the sheet and pick the flavours with more than a third of the strokes.',
      right: 'Each scoop makes one stroke, on the line of its own flavour. So at the end every line holds the true count, and every flavour that was sold has a line.',
      use: 'In everyday code. It is short, clear, and it gives all counts on top.',
      views: { scoops: { type: 'row', label: 'flavour of each scoop' }, tally: { type: 'map', label: 'tally: flavour → scoops' } },
      *steps({ scoops }) {
        const n = scoops.length, tally = new Map()
        yield { at: 'begin', say: 'The sheet is empty.', vars: {}, scoops: { cells: scoops }, tally: { pairs: tally } }
        for (let i = 0; i < n; i++) {
          const x = scoops[i], c = (tally.get(x) ?? 0) + 1
          tally.set(x, c)
          yield { at: 'add', say: c === 1 ? `The first scoop of flavour ${x}. It gets a line of its own.` : `Flavour ${x} again, that makes ${c}.`, vars: {}, scoops: { cells: scoops, at: { i }, tone: { kept: range(0, i), now: [i] } }, tally: { pairs: tally, tone: { now: [x] } } }
        }
        const answer = [...tally].filter(([, c]) => 3 * c > n).map(([x]) => x).sort((p, q) => p - q)
        yield { at: 'pick', say: `Now read the sheet. More than a third of ${n} means at least ${Math.floor(n / 3) + 1}. ${told(answer)}.`, vars: {}, scoops: { cells: scoops, tone: { good: answer.flatMap((x) => placesOf(scoops, x)) } }, tally: { pairs: tally, tone: { good: answer } } }
        return answer
      },
      code: {
        python: `
def favourites(scoops):
    tally = {}                                      #@ begin
    for flavour in scoops:
        tally[flavour] = tally.get(flavour, 0) + 1  #@ add
    found = [x for x, count in tally.items() if 3 * count > len(scoops)]   #@ pick
    return sorted(found)                            #@ pick
`,
        js: `
function favourites(scoops) {
  const tally = new Map();                          //@ begin
  for (const flavour of scoops) {
    tally.set(flavour, (tally.get(flavour) ?? 0) + 1);   //@ add
  }
  const found = [];
  for (const [flavour, count] of tally) {
    if (3 * count > scoops.length) found.push(flavour);  //@ pick
  }
  return found.sort((x, y) => x - y);               //@ pick
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] favourites(int[] scoops) {
    Map<Integer, Integer> tally = new HashMap<>();  //@ begin
    for (int flavour : scoops) {
      tally.merge(flavour, 1, Integer::sum);        //@ add
    }
    List<Integer> found = new ArrayList<>();
    for (Map.Entry<Integer, Integer> line : tally.entrySet()) {
      if (3 * line.getValue() > scoops.length) found.add(line.getKey());   //@ pick
    }
    Collections.sort(found);                        //@ pick
    return found.stream().mapToInt(Integer::intValue).toArray();
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> favourites(const vector<int>& scoops) {
  int n = scoops.size();
  unordered_map<int, int> tally;                    //@ begin
  for (int flavour : scoops) {
    tally[flavour]++;                               //@ add
  }
  vector<int> found;
  for (auto& line : tally) {
    if (3 * line.second > n) found.push_back(line.first);   //@ pick
  }
  sort(found.begin(), found.end());                 //@ pick
  return found;
}
`,
      },
    },
    {
      id: 'three-leave-together',
      name: 'Three different ones leave together',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two walks, with at most a few comparisons per scoop. Two flavours and two counters are all that is remembered.',
      idea: [
        'There can never be three favourites: each has more than a third, so together they would have more scoops than were sold. **Two seats** are enough for all that matter.',
        'Go through the scoops. A scoop whose flavour sits on a seat already waits there too. A new flavour takes a free seat. If both seats are taken by others, there are three different scoops: this one and one from each seat. All three leave.',
        'At the end at most two flavours are left on the seats. A favourite is always among them. But who is left over need not be a favourite, so count both in a second walk.',
      ],
      right: 'When three different scoops leave, a flavour loses one of them at most, and the list gets shorter by three. Who had more than a third before still has more than a third of the rest: from 4 of 9 it becomes at least 3 of 6. So a favourite can never be driven out completely, and it sits on a seat at the end. The second walk throws out the others.',
      use: 'When there are very many different values and little memory, for example in a stream of data that can be read twice.',
      views: { scoops: { type: 'row', label: 'flavour of each scoop' }, seats: { type: 'map', label: 'the two seats: flavour → waiting' } },
      *steps({ scoops }) {
        const n = scoops.length, seat = [{ x: 0, open: [] }, { x: 0, open: [] }], gone = []
        const pairs = () => seat.filter((s) => s.open.length).map((s) => [s.x, s.open.length])
        const waiting = () => seat.flatMap((s) => s.open)
        yield { at: 'begin', say: 'Both seats are free. At most two flavours can be favourites.', vars: {}, scoops: { cells: scoops }, seats: { pairs: [] } }
        for (let i = 0; i < n; i++) {
          const x = scoops[i], own = seat.find((s) => s.x === x), free = seat.find((s) => !s.open.length)
          if (own) {
            const back = !own.open.length
            own.open.push(i)
            yield { at: own === seat[0] ? 'more-a' : 'more-b', say: back ? `${x} had this seat before, and nobody has taken it. The scoop waits there.` : `Another ${x}. It waits with the others of its kind, ${own.open.length} now.`, vars: {}, scoops: { cells: scoops, at: { i }, tone: { gone, kept: waiting().filter((p) => p !== i), now: [i] } }, seats: { pairs: pairs(), tone: { now: [x] } } }
          } else if (free) {
            free.x = x
            free.open.push(i)
            yield { at: seat[0] === free ? 'first' : 'second', say: `${a(x)[0].toUpperCase()}${a(x).slice(1)}, and a seat is free. The flavour sits down.`, vars: {}, scoops: { cells: scoops, at: { i }, tone: { gone, kept: waiting().filter((p) => p !== i), now: [i] } }, seats: { pairs: pairs(), tone: { now: [x] } } }
          } else {
            const [p, q] = seat.map((s) => s.open.pop())
            yield { at: 'leave', say: `${a(x)[0].toUpperCase()}${a(x).slice(1)}, and both seats are taken by others. ${scoops[p]}, ${scoops[q]} and ${x} are three different scoops: all three leave.`, vars: {}, scoops: { cells: scoops, at: { i }, tone: { gone, kept: waiting(), bad: [p, q, i] } }, seats: { pairs: pairs() } }
            gone.push(p, q, i)
          }
        }
        const left = pairs().map(([x]) => x)
        yield { at: 'recount', say: left.length ? `Left over: ${and(left)}. No other flavour can be a favourite. But being left over is no proof, so count again.` : 'Nobody is left over, so there is no favourite. The second walk finds nothing.', vars: {}, scoops: { cells: scoops, tone: { gone, pair: waiting() } }, seats: { pairs: pairs(), tone: { pair: left } } }
        const answer = []
        for (const x of left) {
          const places = placesOf(scoops, x), count = places.length, much = 3 * count > n
          if (much) answer.push(x)
          yield { at: 'recount', say: `Flavour ${x} has ${count} of all ${n} scoops. 3 · ${count} = ${3 * count} is ${much ? `more than ${n}, so it is a favourite` : `not more than ${n}, so it drops out`}.`, vars: {}, scoops: { cells: scoops, tone: { [much ? 'good' : 'bad']: places } }, seats: { pairs: pairs(), tone: { [much ? 'good' : 'bad']: [x] } } }
        }
        answer.sort((p, q) => p - q)
        yield { at: 'end', say: `${told(answer)}.`, vars: {}, scoops: { cells: scoops, tone: { good: answer.flatMap((x) => placesOf(scoops, x)) } }, seats: { pairs: pairs(), tone: { good: answer } } }
        return answer
      },
      code: {
        python: `
def favourites(scoops):
    a = b = None
    count_a = count_b = 0                     #@ begin
    for flavour in scoops:
        if flavour == a:
            count_a += 1                      #@ more-a
        elif flavour == b:
            count_b += 1                      #@ more-b
        elif count_a == 0:
            a, count_a = flavour, 1           #@ first
        elif count_b == 0:
            b, count_b = flavour, 1           #@ second
        else:
            count_a -= 1                      #@ leave
            count_b -= 1                      #@ leave
    found = [x for x in (a, b) if 3 * scoops.count(x) > len(scoops)]   #@ recount
    return sorted(found)                      #@ end
`,
        js: `
function favourites(scoops) {
  let a = 0, b = 0;
  let countA = 0, countB = 0;                 //@ begin
  for (const flavour of scoops) {
    if (flavour === a) {
      countA++;                               //@ more-a
    } else if (flavour === b) {
      countB++;                               //@ more-b
    } else if (countA === 0) {
      a = flavour; countA = 1;                //@ first
    } else if (countB === 0) {
      b = flavour; countB = 1;                //@ second
    } else {
      countA--; countB--;                     //@ leave
    }
  }
  const found = [];
  for (const x of [a, b]) {
    let count = 0;
    for (const flavour of scoops) {
      if (flavour === x) count++;             //@ recount
    }
    if (3 * count > scoops.length) found.push(x);   //@ recount
  }
  return found.sort((x, y) => x - y);         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] favourites(int[] scoops) {
    int a = 0, b = 0;
    int countA = 0, countB = 0;               //@ begin
    for (int flavour : scoops) {
      if (flavour == a) {
        countA++;                             //@ more-a
      } else if (flavour == b) {
        countB++;                             //@ more-b
      } else if (countA == 0) {
        a = flavour; countA = 1;              //@ first
      } else if (countB == 0) {
        b = flavour; countB = 1;              //@ second
      } else {
        countA--; countB--;                   //@ leave
      }
    }
    List<Integer> found = new ArrayList<>();
    for (int x : new int[]{a, b}) {
      int count = 0;
      for (int flavour : scoops) {
        if (flavour == x) count++;            //@ recount
      }
      if (3 * count > scoops.length) found.add(x);   //@ recount
    }
    Collections.sort(found);                  //@ end
    return found.stream().mapToInt(Integer::intValue).toArray();
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> favourites(const vector<int>& scoops) {
  int n = scoops.size(), a = 0, b = 0;
  int countA = 0, countB = 0;                 //@ begin
  for (int flavour : scoops) {
    if (flavour == a) {
      countA++;                               //@ more-a
    } else if (flavour == b) {
      countB++;                               //@ more-b
    } else if (countA == 0) {
      a = flavour; countA = 1;                //@ first
    } else if (countB == 0) {
      b = flavour; countB = 1;                //@ second
    } else {
      countA--; countB--;                     //@ leave
    }
  }
  vector<int> found;
  for (int x : {a, b}) {
    int total = 0;
    for (int flavour : scoops) {
      if (flavour == x) total++;              //@ recount
    }
    if (3 * total > n) found.push_back(x);    //@ recount
  }
  sort(found.begin(), found.end());           //@ end
  return found;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns who is left over, without counting again',
      js: `
function favourites(scoops) {
  let a = 0, b = 0, countA = 0, countB = 0;
  for (const x of scoops) {
    if (x === a) countA++;
    else if (x === b) countB++;
    else if (countA === 0) { a = x; countA = 1; }
    else if (countB === 0) { b = x; countB = 1; }
    else { countA--; countB--; }
  }
  const left = [];
  if (countA) left.push(a);
  if (countB) left.push(b);
  return left.sort((x, y) => x - y);
}
`,
    },
    {
      name: 'Lets exactly a third count',
      js: `
function favourites(scoops) {
  const tally = new Map();
  for (const x of scoops) tally.set(x, (tally.get(x) ?? 0) + 1);
  return [...tally].filter(([, count]) => 3 * count >= scoops.length).map(([x]) => x).sort((x, y) => x - y);
}
`,
    },
    {
      name: 'Has only one seat',
      js: `
function favourites(scoops) {
  let seat = 0, count = 0;
  for (const x of scoops) {
    if (count === 0) seat = x;
    count += x === seat ? 1 : -1;
  }
  return 3 * scoops.filter((x) => x === seat).length > scoops.length ? [seat] : [];
}
`,
    },
    {
      name: 'Looks for a free seat before the own one',
      js: `
function favourites(scoops) {
  let a = 0, b = 0, countA = 0, countB = 0;
  for (const x of scoops) {
    if (countA === 0) { a = x; countA = 1; }
    else if (countB === 0) { b = x; countB = 1; }
    else if (x === a) countA++;
    else if (x === b) countB++;
    else { countA--; countB--; }
  }
  return [a, b].filter((seat) => 3 * scoops.filter((x) => x === seat).length > scoops.length).sort((x, y) => x - y);
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking “left over” for “favourite”', text: 'After 1, 2 and 3 have left together, the 4 finds a free seat and is left over, though it was sold only once. The first walk says who cannot be a favourite. Who really is one, only counting shows.', wrong: 'Returns who is left over, without counting again', shows: { scoops: [1, 2, 3, 4] } },
    { title: 'At least a third instead of more', text: 'If three flavours could have exactly a third and still count, there would be three answers, and two seats would be too few. The two rules belong together.', wrong: 'Lets exactly a third count', shows: { scoops: [1, 2, 3] } },
    { title: 'One flavour on both seats', text: 'First ask whether the flavour sits somewhere already, only then look for a free seat. Otherwise the second 5 sits down on the other seat. Then the 5 stands in the answer twice, and in longer lists a favourite may find no seat.', wrong: 'Looks for a free seat before the own one', shows: { scoops: [5, 5] } },
    { title: 'Using the method for “more than half”', text: 'With one seat, two scoops leave at a time. That keeps a flavour with more than half, but one with only more than a third can be driven out.', wrong: 'Has only one seat', shows: { scoops: [1, 1, 2, 2] } },
  ],
  questions: [
    { q: 'Why can there be at most two?', a: 'Say three flavours had more than a third each. Three times more than a third is more than the whole, so more scoops would have been sold than were sold. For the same reason only one value can fill more than half.' },
    { q: 'What if I look for values above a quarter, or a tenth?', a: 'For more than a k-th part you need k − 1 seats, and k different scoops leave together. For a tenth that is nine seats. In general this is called the Misra-Gries summary.' },
    { q: 'What do the counters on the seats say at the end?', a: 'Not the true count, but not far from it. A flavour loses one scoop for each group of three that leaves, and there are at most n / 3 groups. So the counter is too small by at most a third of the list.' },
    { q: 'What if the data can be read only once?', a: 'Then you get two candidates and the promise that no favourite is missing. Whether they really have more than a third, you cannot say for certain without a second look.' },
    { q: 'Can I compare the count with n / 3?', a: 'For “more than a third” yes, even if the division cuts off the rest. For “at least a third” it goes wrong: 8 / 3 is cut to 2, and 2 of 8 scoops are less than a third. With `3 * count` on one side nothing is ever cut off.' },
  ],
  related: ['value-that-fills-more-than-half', 'k-most-frequent-values'],
}
