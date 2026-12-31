const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const NAMES = { t: 'toffee', m: 'mint', c: 'cherry' }
const some = (n, one) => `${n} ${one}`

export default {
  rank: 736,
  title: 'Remove runs of k equal letters',
  also: ['remove all adjacent duplicates in string ii', 'remove k consecutive equal characters', 'remove groups of k equal neighbours'],
  level: 'medium',
  tags: ['stack', 'counting', 'simulation'],
  topics: ['stacks'],
  about: 'A machine packs k equal sweets that lie side by side, and the belt closes up. Which sweets are left when no bag can be filled?',

  task: [
    'Sweets lie on a belt, one small letter for each kind, and `sweets` names them from left to right. A machine looks for `k` equal sweets that lie side by side, packs them into a bag, and the belt closes the gap. So sweets that were far apart can become neighbours, and the machine goes on.',
    'A bag takes exactly `k` sweets. If more equal ones lie side by side, the rest stays on the belt. Return the sweets that are left when no bag can be filled any more. In which order the bags are packed makes no difference to the end.',
  ],
  call: {
    name: 'leftOver',
    takes: {
      sweets: { type: 'string', label: 'Sweets on the belt', least: 0, upTo: 100000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      k: { type: 'int', label: 'Sweets in a bag k', min: 2, max: 100000 },
    },
    gives: 'string',
  },
  examples: [
    { in: { sweets: 'mttccctmmm', k: 3 }, out: 'm', why: 'ccc goes into a bag. Now tt and t touch, so ttt goes too. Now four m lie side by side: three go, one stays.' },
    { in: { sweets: 'pppppq', k: 3 }, out: 'ppq', why: 'Five p are one full bag and two left over. The bag never takes more than three.' },
    { in: { sweets: 'aabbaab', k: 4 }, out: 'aabbaab', why: 'There are four a, but bb lies between them. No four equal ones ever touch.' },
    { in: { sweets: 'xyyxxz', k: 2 }, out: 'xz', why: 'With k = 2 pairs vanish: first yy, then two of the three x.' },
  ],
  limits: [
    { is: '0 to 100,000 sweets', so: 'With k = 3 up to 33,333 bags are packed. Going back to the front each time means over a billion looks.' },
    { is: 'k from 2 to 100,000', so: 'k can be larger than the number of sweets. Then nothing happens at all.', met: ({ sweets, k }) => k === 2 || (k === 100000 && sweets.length < k) },
  ],
  hints: [
    'Read the belt from left to right and keep what is left so far. Which part of it can a new sweet touch?',
    'It is not enough to know the last kind. You also have to know how many equal ones lie there. Is it necessary to count them each time?',
    'When a bag is packed, the run below it is the last one again. It was interrupted, but it has not changed. What do you still know about it?',
  ],
  asks: {
    views: { sweets: { type: 'row', label: 'the belt' } },
    *steps({ sweets, k }) {
      const draw = (say, cells, tone = {}, vars = {}) => ({ say, vars, sweets: { cells, tone } })
      yield draw('Ten sweets: t is toffee, m is mint, c is cherry. A bag takes 3 equal ones that lie side by side.', sweets, {}, { k })
      yield draw('There are three t, but not side by side. So they do not fill a bag yet.', sweets, { bad: [1, 2, 6] }, { k })
      yield draw('The three c do. They go into a bag, and the belt closes the gap.', sweets, { pair: [3, 4, 5] }, { k })
      yield draw('Now the t from the left and the t from the right have met. That is the next bag.', 'mtttmmm', { pair: [1, 2, 3] }, { k })
      yield draw('Now four m lie side by side. A bag takes exactly three of them, not all four.', 'mmmm', { pair: [0, 1, 2] }, { k })
      yield draw('One m is left and no bag can be filled. The answer is the text “m”.', 'm', { good: [0] }, { k })
    },
  },
  cases: [
    { name: 'Empty belt', in: { sweets: '', k: 2 } },
    { name: 'One sweet', in: { sweets: 'a', k: 2 } },
    { name: 'Exactly one bag', in: { sweets: 'dddd', k: 4 } },
    { name: 'k larger than the belt', in: { sweets: 'aaaa', k: 100000 } },
    { name: 'A chain from the inside out', in: { sweets: 'aabbcccbaa', k: 3 } },
    { name: 'Many of a kind, never three together', in: { sweets: 'aabbccbcbaa', k: 3 } },
    { name: 'Everything goes, layer by layer', in: { sweets: 'aabbcccba', k: 3 } },
    { name: 'A run that is interrupted twice', in: { sweets: 'abbbacccaad', k: 3 } },
    { name: 'Two full bags side by side', in: { sweets: 'eeeeeeee', k: 4 } },
    { name: 'One is missing at the end', in: { sweets: 'hhiiihiijj', k: 3 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 10)) => ({ sweets: r.word(n, r.pick(['ab', 'ab', 'abc'])), k: r.pick([2, 3, 3, 4]) }),
  // Two of a kind go in, the third comes back at the very end: aabbcc … cba
  worst(n) {
    const m = Math.floor(n / 3), kinds = Array.from({ length: m }, (_, i) => 'abc'[i % 3])
    return { sweets: kinds.map((c) => c + c).join('') + kinds.reverse().join('') + 'z'.repeat(n - 3 * m), k: 3 }
  },

  approaches: [
    {
      id: 'pack-and-begin-again',
      name: 'Pack a bag and begin again at the front',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Up to n / k bags are packed. For each of them the belt is walked from the front, and afterwards it closes up, which moves everything behind the gap.',
      idea: [
        'Walk along the belt and count how many equal sweets you have just passed. A different one sets the count back to 1.',
        'When the count reaches `k`, take these `k` out and close the gap. Then begin again at the front, because in front of the gap a run may have become longer. When a walk comes to the end, the belt is finished.',
      ],
      right: 'It does what the machine does, one bag after the other. The order does not matter: two bags either share no sweet, then none disturbs the other. Or they lie in one run that is too long, and then the same number of equal sweets is left, whichever k of them are taken.',
      use: 'For short belts, and to check the faster ways.',
      views: { sweets: { type: 'row', label: 'the belt' } },
      *steps({ sweets, k }) {
        yield { at: 'begin', say: sweets ? 'Walk along the belt and count equal neighbours.' : 'The belt is empty, so nothing is left.', vars: { k }, sweets: { cells: sweets } }
        for (let i = 0, run = 0, bags = 0; ;) {
          while (i < sweets.length) { run = i && sweets[i] === sweets[i - 1] ? run + 1 : 1; if (run === k) break; i++ }
          if (i >= sweets.length) break
          bags++
          const c = sweets[i], from = i - k + 1
          yield { at: ['walk', 'pack'], say: `At place ${i} the count for ${c} reaches ${k}. These ${k} go into bag ${bags}.`, vars: { i, run, k }, sweets: { cells: sweets, at: { i }, tone: { kept: range(0, from), pair: range(from, i + 1) } } }
          const left = sweets[from - 1], right = sweets[i + 1]
          sweets = sweets.slice(0, from) + sweets.slice(i + 1)
          const meet = left && right ? (left === right ? `and ${left} meets ${right}. The run gets longer` : `and ${left} meets ${right}`) : 'and nothing new meets'
          yield { at: 'again', say: `The gap closes, ${meet}. Begin again at the front.`, vars: { i: 0, run: 0, k }, sweets: { cells: sweets, tone: left && right ? { now: [from - 1, from] } : {} } }
          i = 0; run = 0
        }
        yield { at: 'end', say: sweets ? `This time the walk comes to the end without a full bag. “${sweets}” is left.` : 'Everything is packed. The answer is an empty text.', vars: { k }, sweets: { cells: sweets, tone: { good: range(0, sweets.length) } } }
        return sweets
      },
      code: {
        python: `
def left_over(sweets, k):
    i = run = 0                                    #@ begin
    while i < len(sweets):
        same = i > 0 and sweets[i] == sweets[i - 1]
        run = run + 1 if same else 1               #@ walk
        if run == k:
            sweets = sweets[:i - k + 1] + sweets[i + 1:]   #@ pack
            i = 0                                  #@ again
        else:
            i += 1
    return sweets                                  #@ end
`,
        js: `
function leftOver(sweets, k) {
  let i = 0, run = 0;                              //@ begin
  while (i < sweets.length) {
    const same = i > 0 && sweets[i] === sweets[i - 1];
    run = same ? run + 1 : 1;                      //@ walk
    if (run === k) {
      sweets = sweets.slice(0, i - k + 1) + sweets.slice(i + 1);   //@ pack
      i = 0;                                       //@ again
    } else {
      i++;
    }
  }
  return sweets;                                   //@ end
}
`,
        java: `
class Solution {
  static String leftOver(String sweets, int k) {
    int i = 0, run = 0;                            //@ begin
    while (i < sweets.length()) {
      boolean same = i > 0 && sweets.charAt(i) == sweets.charAt(i - 1);
      run = same ? run + 1 : 1;                    //@ walk
      if (run == k) {
        sweets = sweets.substring(0, i - k + 1) + sweets.substring(i + 1);   //@ pack
        i = 0;                                     //@ again
      } else {
        i++;
      }
    }
    return sweets;                                 //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string leftOver(string sweets, int k) {
  int i = 0, run = 0;                              //@ begin
  while (i < (int)sweets.size()) {
    bool same = i > 0 && sweets[i] == sweets[i - 1];
    run = same ? run + 1 : 1;                      //@ walk
    if (run == k) {
      sweets.erase(i - k + 1, k);                  //@ pack
      i = 0;                                       //@ again
    } else {
      i++;
    }
  }
  return sweets;                                   //@ end
}
`,
      },
    },
    {
      id: 'stack-of-sweets',
      name: 'A stack of sweets, count from the top',
      time: 'O(n · k)', space: 'O(n)',
      growth: false,
      cost: 'After each sweet up to k sweets on top of the stack are looked at. For small k that is quick. With k = 50,000 and a belt full of equal sweets it is over a billion looks.',
      idea: [
        'There is no need to go back to the front. Everything left of the reading place is settled, except for its end. So keep what is left so far on a stack.',
        'Put the next sweet on top. Then count downwards how many equal ones lie there. If there are `k`, take them off. The sweets below are on top again, and the next sweet touches them.',
      ],
      right: 'Before a new sweet comes, no k equal ones lie side by side on the stack. The new one can only make the run at the top longer, by one. So if there is a full bag, it is exactly the k topmost sweets, and after they are gone nothing else on the stack has changed.',
      use: 'When k is small, such as 2 or 3. For large k the same sweets are counted again and again.',
      views: { sweets: { type: 'row', label: 'the belt' }, left: { type: 'stack', label: 'left so far, sweet by sweet' } },
      *steps({ sweets, k }) {
        const left = []
        const draw = (at, say, i, tone = {}, vars = {}) => ({ at, say, vars: { ...vars, k }, sweets: { cells: sweets, at: i === undefined ? {} : { i }, tone: { gone: range(0, i ?? sweets.length), ...(i !== undefined && { now: [i] }) } }, left: { cells: left, tone } })
        yield { ...draw('begin', sweets ? 'Nothing is read yet, the stack is empty.' : 'The belt is empty, so nothing is left.'), sweets: { cells: sweets } }
        for (let i = 0; i < sweets.length; i++) {
          const c = sweets[i]
          left.push(c)
          let run = 0
          while (run < k && run < left.length && left[left.length - 1 - run] === c) run++
          const top = range(left.length - run, left.length)
          if (run < k) { yield draw(['put', 'look'], `${c} goes on top. Counting down there ${run === 1 ? 'is' : 'are'} ${some(run, c)}, a bag needs ${k}.`, i, { now: top }, { run }); continue }
          yield draw(['put', 'look'], `${c} goes on top. Counting down there are ${some(run, c)}. The bag is full.`, i, { pair: top }, { run })
          left.length -= k
          yield draw('pack', `Take the ${k} off.${left.length ? ` Now ${left.at(-1)} is on top again.` : ' The stack is empty again.'}`, i, left.length ? { kept: [left.length - 1] } : {}, { run })
        }
        yield { ...draw('end', left.length ? `The belt is read. From the bottom to the top “${left.join('')}” is left.` : 'The belt is read and nothing is left.'), left: { cells: left, tone: { good: range(0, left.length) } } }
        return left.join('')
      },
      code: {
        python: `
def left_over(sweets, k):
    left = []                                      #@ begin
    for sweet in sweets:
        left.append(sweet)                         #@ put
        run = 0
        while run < k and run < len(left) and left[-1 - run] == sweet:
            run += 1                               #@ look
        if run == k:
            del left[-k:]                          #@ pack
    return "".join(left)                           #@ end
`,
        js: `
function leftOver(sweets, k) {
  const left = [];                                 //@ begin
  for (const sweet of sweets) {
    left.push(sweet);                              //@ put
    let run = 0;
    while (run < k && left[left.length - 1 - run] === sweet) {
      run++;                                       //@ look
    }
    if (run === k) {
      left.length -= k;                            //@ pack
    }
  }
  return left.join("");                            //@ end
}
`,
        java: `
class Solution {
  static String leftOver(String sweets, int k) {
    StringBuilder left = new StringBuilder();      //@ begin
    for (char sweet : sweets.toCharArray()) {
      left.append(sweet);                          //@ put
      int run = 0, size = left.length();
      while (run < k && run < size && left.charAt(size - 1 - run) == sweet) {
        run++;                                     //@ look
      }
      if (run == k) {
        left.setLength(size - k);                  //@ pack
      }
    }
    return left.toString();                        //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string leftOver(const string& sweets, int k) {
  string left;                                     //@ begin
  for (char sweet : sweets) {
    left.push_back(sweet);                         //@ put
    int run = 0, size = left.size();
    while (run < k && run < size && left[size - 1 - run] == sweet) {
      run++;                                       //@ look
    }
    if (run == k) {
      left.resize(size - k);                       //@ pack
    }
  }
  return left;                                     //@ end
}
`,
      },
    },
    {
      id: 'stack-of-runs',
      name: 'A stack of runs, each with its count',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each sweet raises one count or opens one run, and a run is taken off at most once. How large k is does not matter any more.',
      idea: [
        'Put runs on the stack, not sweets: the kind, and how many of it lie there. If the next sweet is of the same kind as the run on top, the count goes up by one. If not, it opens a new run with count 1.',
        'When a count reaches `k`, the whole run goes off. The run below comes to the top again, **with the count it had before**. If the next sweet is of its kind, that count goes on. Nothing is counted twice.',
      ],
      right: 'Two runs that lie on each other are of different kinds, and every count is below k. So the stack is just a short way to write what is left. The sweets below are not touched while something lies on them, so their count is still right when they come to the top again, however much came and went in between.',
      use: 'Always. A stack often gets quicker when each entry also carries what you would otherwise have to count again.',
      views: { sweets: { type: 'row', label: 'the belt' }, runs: { type: 'stack', label: 'left so far, run by run' } },
      *steps({ sweets, k }) {
        const runs = [], cells = () => runs.map(([c, n]) => `${c} × ${n}`)
        let back = false
        const draw = (at, say, i, look) => ({ at, say, vars: { k }, sweets: { cells: sweets, at: i === undefined ? {} : { i }, tone: { gone: range(0, i ?? sweets.length), ...(i !== undefined && { now: [i] }) } }, runs: { cells: cells(), tone: look && runs.length ? { [look]: [runs.length - 1] } : {} } })
        yield { ...draw('begin', sweets ? 'The stack is empty. Each entry will be a kind of sweet and how many of it lie there.' : 'The belt is empty, so nothing is left.'), sweets: { cells: sweets } }
        for (let i = 0; i < sweets.length; i++) {
          const c = sweets[i], top = runs.at(-1)
          let say, at
          if (top?.[0] === c) {
            top[1]++
            at = 'grow'
            say = back ? `${c} meets the ${c} that have waited below. Their count was kept, so it goes on from ${top[1] - 1} to ${top[1]}.` : `Another ${c}. The count on top goes up to ${top[1]}.`
          } else {
            runs.push([c, 1])
            at = 'open'
            say = top ? `${c} is not ${top[0]}, so it opens a new run on top. The ${top[0]} × ${top[1]} waits below.` : `${i ? `The stack is empty, so ${c}` : `${NAMES[c] ? `${c} for ${NAMES[c]}` : c} is the first one. It`} opens a run with count 1.`
          }
          back = false
          const full = runs.at(-1)[1] === k
          yield draw(at, full ? `${say} That is a full bag.` : say, i, full ? 'pair' : 'now')
          if (!full) continue
          runs.pop()
          back = runs.length > 0
          yield draw('pack', back ? `The whole run goes off. ${cells().at(-1)} is on top again and still knows its count.` : 'The whole run goes off, and the stack is empty.', i, 'kept')
        }
        const rest = runs.map(([c, n]) => c.repeat(n)).join('')
        yield { ...draw('end', rest ? `The belt is read. Write the runs out from the bottom to the top: “${rest}”.` : 'The belt is read and nothing is left.'), runs: { cells: cells(), tone: { good: range(0, runs.length) } } }
        return rest
      },
      code: {
        python: `
def left_over(sweets, k):
    runs = []                                      #@ begin
    for sweet in sweets:
        if runs and runs[-1][0] == sweet:
            runs[-1][1] += 1                       #@ grow
        else:
            runs.append([sweet, 1])                #@ open
        if runs[-1][1] == k:
            runs.pop()                             #@ pack
    return "".join(kind * count for kind, count in runs)   #@ end
`,
        js: `
function leftOver(sweets, k) {
  const runs = [];                                 //@ begin
  for (const sweet of sweets) {
    const top = runs.at(-1);
    if (top && top.kind === sweet) {
      top.count++;                                 //@ grow
    } else {
      runs.push({ kind: sweet, count: 1 });        //@ open
    }
    if (runs.at(-1).count === k) {
      runs.pop();                                  //@ pack
    }
  }
  return runs.map(({ kind, count }) => kind.repeat(count)).join("");   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String leftOver(String sweets, int k) {
    StringBuilder kinds = new StringBuilder();     //@ begin
    Deque<Integer> counts = new ArrayDeque<>();    //@ begin
    for (char sweet : sweets.toCharArray()) {
      int top = kinds.length() - 1;
      if (top >= 0 && kinds.charAt(top) == sweet) {
        counts.push(counts.pop() + 1);             //@ grow
      } else {
        kinds.append(sweet);                       //@ open
        counts.push(1);                            //@ open
      }
      if (counts.peek() == k) {
        kinds.setLength(kinds.length() - 1);       //@ pack
        counts.pop();                              //@ pack
      }
    }
    StringBuilder left = new StringBuilder();
    for (char kind : kinds.toString().toCharArray()) {
      left.append(String.valueOf(kind).repeat(counts.pollLast()));   //@ end
    }
    return left.toString();                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

string leftOver(const string& sweets, int k) {
  vector<pair<char, int>> runs;                    //@ begin
  for (char sweet : sweets) {
    if (!runs.empty() && runs.back().first == sweet) {
      runs.back().second++;                        //@ grow
    } else {
      runs.push_back({sweet, 1});                  //@ open
    }
    if (runs.back().second == k) {
      runs.pop_back();                             //@ pack
    }
  }
  string left;
  for (auto [kind, count] : runs) left.append(count, kind);   //@ end
  return left;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the count of the run below',
      js: `
function leftOver(sweets, k) {
  const runs = [];
  let packed = false;
  for (const sweet of sweets) {
    const top = runs.at(-1);
    if (top && top.kind === sweet && !packed) top.count++;
    else runs.push({ kind: sweet, count: 1 });
    packed = runs.at(-1).count === k;
    if (packed) runs.pop();
  }
  return runs.map(({ kind, count }) => kind.repeat(count)).join("");
}
`,
    },
    {
      name: 'Takes the whole run when it is longer than k',
      js: `
function leftOver(sweets, k) {
  const run = new RegExp("(.)\\\\1{" + (Math.min(k, 60000) - 1) + ",}");
  while (run.test(sweets)) sweets = sweets.replace(run, "");
  return sweets;
}
`,
    },
    {
      name: 'Fills bags with equal sweets from anywhere',
      js: `
function leftOver(sweets, k) {
  const rest = {};
  for (const sweet of sweets) rest[sweet] = ((rest[sweet] ?? 0) + 1) % k;
  return [...sweets].filter((sweet) => rest[sweet]-- > 0).join("");
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting from 1 again after a bag', text: 'When a run is packed, the one below was only interrupted. Its sweets still lie there, so its count goes on from the old number.', wrong: 'Forgets the count of the run below', shows: { sweets: 'abba', k: 2 } },
    { title: 'Packing a whole long run', text: 'Four equal ones with k = 3 leave one behind. The rule says exactly k, so test for `== k` at each sweet, and not at the end of a run.', wrong: 'Takes the whole run when it is longer than k', shows: { sweets: 'uuuu', k: 3 } },
    { title: 'Reading the belt only once', text: 'After a bag is gone, new neighbours meet. A single walk that never looks back leaves aaa on the belt aabbba, although it fills a bag.' },
    { title: 'Counting each kind on the whole belt', text: 'Three equal sweets fill a bag only if they come to lie side by side. What never touches stays, however many there are.', wrong: 'Fills bags with equal sweets from anywhere', shows: { sweets: 'aba', k: 2 } },
  ],
  questions: [
    { q: 'Why was a plain stack of letters enough for pairs?', a: 'With k = 2 a run never gets longer than 1, because the second one makes it vanish at once. So the count is always 1, and there is no need to write it down. From k = 3 on it can be 1 or 2, and then it matters.' },
    { q: 'Does it matter which bag is packed first?', a: 'No. Two full bags either have no sweet in common, or they are part of one long run of equal ones. In both cases the same belt is left after both. So every order leads to the same end.' },
    { q: 'What if a run of k or more vanished as a whole, as in many games?', a: 'Then the order does matter. In aaabbba with k = 3 you can take aaa first and are left with one a at the end. If you take bbb first, four a meet and all of them go. Such a rule needs an order that is laid down.' },
    { q: 'Can it be done without a second list?', a: 'Yes, in languages in which the text can be changed. The front part of the text serves as the stack, because it never holds more than was read. You still need the counts, one number for each place.' },
  ],
  related: ['remove-equal-neighbours', 'shorten-runs-of-letters', 'decode-nested-repeats'],
}
