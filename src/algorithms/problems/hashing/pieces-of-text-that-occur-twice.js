const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const times = (n) => ['', 'once', 'twice', 'three times'][n] ?? `${n} times`
const pieces = (text, k) => range(0, text.length - k + 1).map((i) => text.slice(i, i + k))
const list = (names) => (names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

export default {
  rank: 680,
  title: 'Pieces of length k that occur twice',
  known: ['k-mer counting'],
  also: ['repeated dna sequences', 'repeated substrings of length k', 'duplicate substrings of fixed length'],
  level: 'medium',
  sections: ['sliding-window', 'advanced-strings'],
  tags: ['hash set', 'hash map', 'sliding window', 'rolling hash'],
  topics: ['hash-tables'],
  about: 'List every piece of k neighbouring letters that a long text holds at least twice, and name each only once.',

  task: [
    'A dance is written down as a text `dance`, one letter for each step. There are nine kinds of steps, a to i. A figure is a run of `k` steps, one directly after the other.',
    'Which figures come back? Return all figures of exactly `k` steps that are danced at least twice. Name each of them once, however often it comes, in any order. Two copies of a figure may share steps. If no figure comes back, return an empty list.',
  ],
  call: {
    name: 'figuresThatReturn',
    takes: {
      dance: { type: 'string', label: 'Dance', least: 1, upTo: 100000, most: 10, letters: 'a-i', lettersSay: 'only the steps a to i' },
      k: { type: 'int', label: 'Steps in a figure', min: 1, max: 9, most: 5 },
    },
    gives: 'string[]',
  },
  examples: [
    { in: { dance: 'cacacbcacb', k: 3 }, out: ['cac', 'acb'], why: 'cac begins at the places 0, 2 and 6, acb at 3 and 7. All other figures of three steps come once.' },
    { in: { dance: 'aaaa', k: 2 }, out: ['aa'], why: 'aa begins at 0, 1 and 2. The copies share steps, and still the figure is named once.' },
    { in: { dance: 'abcdab', k: 3 }, out: [], why: 'The figures are abc, bcd, cda and dab. ab comes twice, but it has only two steps.' },
    { in: { dance: 'gh', k: 4 }, out: [], why: 'The whole dance is shorter than a figure.' },
  ],
  same: 'any order',
  limits: [
    { is: '1 to 100,000 steps', so: 'There are nearly 100,000 figures. Holding each one against all others would be 5 billion comparisons.' },
    { is: 'k between 1 and 9', so: 'A figure is short. Written with the digits 1 to 9 it is a number that fits into 32 bits.' },
    { is: 'Nine kinds of steps, a to i', so: 'Few enough to give each kind a digit of its own, from 1 to 9.', met: ({ dance }) => 'abcdefghi'.split('').every((c) => dance.includes(c)) },
  ],
  hints: [
    'How many figures does a dance of 10 steps have when k is 3? Write them all down, one below the other, each beginning one step later.',
    'Go through these figures from left to right. What do you have to remember so that you notice “this one I have seen before”?',
    'A figure that comes three times must not be named twice. Which of the three moments is the right one to name it?',
  ],
  asks: {
    views: { dance: { type: 'row', label: 'dance' }, found: { type: 'items', label: 'the answer' } },
    *steps({ dance, k }) {
      const draw = (say, tone, span, cells = []) => ({ say, vars: { k }, dance: { cells: dance, tone, span }, found: { cells } })
      yield draw('A dance of ten steps. A figure is 3 steps in a row, because k is 3. The first one is cac.', { now: [0, 1, 2] }, { figure: [0, 2] })
      yield draw('cac comes again at place 2. The two copies share the step in the middle, and that is allowed.', { good: [0, 1, 2, 3, 4] }, { figure: [0, 2], again: [2, 4] }, ['cac'])
      yield draw('At place 6 it comes for the third time. It is still the same figure, so it is not named again.', { good: [6, 7, 8] }, { figure: [6, 8] }, ['cac'])
      yield draw('aca is danced once, at place 1. That is too little.', { bad: [1, 2, 3] }, { figure: [1, 3] }, ['cac'])
      yield draw('acb is danced at place 3 and at place 7. That is the second figure of the answer.', { good: [3, 4, 5, 7, 8, 9] }, { figure: [3, 5], again: [7, 9] }, ['cac', 'acb'])
      yield draw('No other figure comes back. Return cac and acb, in any order.', {}, {}, ['cac', 'acb'])
    },
  },
  cases: [
    { name: 'One step', in: { dance: 'e', k: 1 } },
    { name: 'Figures of one step', in: { dance: 'abcabca', k: 1 } },
    { name: 'Two copies share most steps', in: { dance: 'aaa', k: 2 } },
    { name: 'Two copies share one step', in: { dance: 'ababa', k: 3 } },
    { name: 'Two copies side by side', in: { dance: 'bcdbcd', k: 3 } },
    { name: 'The second copy ends the dance', in: { dance: 'fgabcfg', k: 2 } },
    { name: 'The whole dance is one figure', in: { dance: 'abab', k: 4 } },
    { name: 'All nine steps, k is 9', in: { dance: 'abcdefghiabcdefghi', k: 9 } },
    { name: 'Four copies of one figure', in: { dance: 'ihihihih', k: 2 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => (n > 10 ? { dance: r.word(n, 'abcdefghi'), k: r.int(4, 6) } : { dance: r.word(n, r.pick(['ab', 'abc'])), k: r.int(1, 4) }),
  worst: (n) => ({ dance: 'i'.repeat(n), k: 9 }),

  approaches: [
    {
      id: 'hold-against-all-before',
      name: 'Hold each figure against all before it',
      time: 'O(n² · k)', space: 'O(k)', growth: false,
      cost: 'About n figures, each compared with up to n others, and a comparison can take k letters. Beside the answer only two figures are kept.',
      idea: [
        'Go through the places at which a figure can begin. Take the figure there and compare it with every figure that begins further left. Count how many are equal.',
        'No equal one: this is its first time. Exactly one: this is its second time, so it goes into the answer. Two or more: it is in the answer already.',
      ],
      right: 'A figure that comes back has exactly one second time. At this moment one equal figure lies to the left, no more and no less. So it is named once, and a figure that is danced only once never gets there.',
      use: 'For texts of a few hundred letters, or as a check for the quick ways.',
      views: { dance: { type: 'row', label: 'dance' }, figures: { type: 'items', label: 'all figures, in the order in which they begin' } },
      *steps({ dance, k }) {
        const all = pieces(dance, k), found = []
        yield { at: 'begin', say: all.length ? `A figure has ${k} ${k === 1 ? 'step' : 'steps'}, so it can begin at the places 0 to ${all.length - 1}. Below the dance stand all of them.` : `The dance has ${dance.length} ${dance.length === 1 ? 'step' : 'steps'}, a figure needs ${k}. So there is no figure at all.`, vars: { k, found }, dance: { cells: dance }, figures: { cells: all } }
        for (const [i, figure] of all.entries()) {
          const equal = range(0, i).filter((j) => all[j] === figure), n = equal.length
          if (n === 1) found.push(figure)
          const say = !i ? `${figure} is the first figure. There is none to the left of it.` : !n ? `${figure} is not among the ${i === 1 ? 'one' : i} before it. This is its first time.` : n === 1 ? `${figure} stands at place ${equal[0]} already. This is its second time, so it belongs to the answer.` : `${figure} stands at the places ${list(equal.map(String))} already. It has been named, so leave it.`
          yield { at: n ? ['look', 'equal', ...(n === 1 ? ['second'] : [])] : 'look', say, vars: { k, found, i, equal: n }, dance: { cells: dance, span: { figure: [i, i + k - 1] }, tone: { [n === 1 ? 'good' : 'now']: range(i, i + k) } }, figures: { cells: all, tone: { [n === 1 ? 'good' : 'now']: [i], [n === 1 ? 'pair' : 'kept']: equal } } }
        }
        yield { at: 'end', say: found.length ? `All places are tried. ${list(found)} ${found.length === 1 ? 'comes' : 'come'} back.` : 'No figure comes back, so the answer is an empty list.', vars: { k, found }, dance: { cells: dance }, figures: { cells: all, tone: { good: range(0, all.length).filter((i) => found.includes(all[i])) } } }
        return found
      },
      code: {
        python: `
def figures_that_return(dance, k):
    found = []                                #@ begin
    for i in range(len(dance) - k + 1):
        figure = dance[i:i + k]               #@ look
        equal = 0
        for j in range(i):                    #@ look
            if dance[j:j + k] == figure:      #@ look
                equal += 1                    #@ equal
        if equal == 1:
            found.append(figure)              #@ second
    return found                              #@ end
`,
        js: `
function figuresThatReturn(dance, k) {
  const found = [];                           //@ begin
  for (let i = 0; i + k <= dance.length; i++) {
    const figure = dance.slice(i, i + k);     //@ look
    let equal = 0;
    for (let j = 0; j < i; j++) {             //@ look
      if (dance.slice(j, j + k) === figure) equal++;   //@ look equal
    }
    if (equal === 1) {
      found.push(figure);                     //@ second
    }
  }
  return found;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] figuresThatReturn(String dance, int k) {
    List<String> found = new ArrayList<>();   //@ begin
    for (int i = 0; i + k <= dance.length(); i++) {
      String figure = dance.substring(i, i + k);   //@ look
      int equal = 0;
      for (int j = 0; j < i; j++) {           //@ look
        if (dance.startsWith(figure, j)) equal++;   //@ look equal
      }
      if (equal == 1) {
        found.add(figure);                    //@ second
      }
    }
    return found.toArray(new String[0]);      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<string> figuresThatReturn(const string& dance, int k) {
  int n = dance.size();
  vector<string> found;                       //@ begin
  for (int i = 0; i + k <= n; i++) {
    string figure = dance.substr(i, k);       //@ look
    int equal = 0;
    for (int j = 0; j < i; j++) {             //@ look
      if (dance.compare(j, k, figure) == 0) equal++;   //@ look equal
    }
    if (equal == 1) {
      found.push_back(figure);                //@ second
    }
  }
  return found;                               //@ end
}
`,
      },
    },
    {
      id: 'two-sets',
      name: 'One set for seen, one for found',
      time: 'O(n · k)', space: 'O(n · k)', growth: false,
      cost: 'Each of the n figures is cut out and looked up, and both take k steps. If all are different, the set holds n texts of k letters.',
      idea: [
        'Slide a window of `k` steps over the dance. It moves on by one step each time, so every figure is seen, also those that overlap.',
        'Keep all figures seen so far in a set. If the figure in the window is in there, it comes back.',
        'It may come back again and again. So the answer is a set too: putting in the same figure a second time changes nothing.',
      ],
      right: 'When the window stands on the second copy of a figure, the first copy has already been put into `seen`. So every figure that comes back is noticed there at the latest. A figure is only looked up before it is put in, so it is never its own copy.',
      use: 'The usual way for short pieces. Python, JavaScript and Java programs in daily life look like this.',
      views: { dance: { type: 'row', label: 'dance' }, seen: { type: 'set', label: 'seen: all figures so far' }, found: { type: 'set', label: 'found: those that came back' } },
      *steps({ dance, k }) {
        const seen = new Set(), found = new Set()
        yield { at: 'begin', say: `The window will be ${k} ${k === 1 ? 'step' : 'steps'} wide. Both sets are empty.`, vars: { k }, dance: { cells: dance }, seen: { cells: seen }, found: { cells: found } }
        for (let i = 0; i + k <= dance.length; i++) {
          const figure = dance.slice(i, i + k), again = seen.has(figure), named = found.has(figure)
          const look = (tone) => ({ cells: dance, span: { window: [i, i + k - 1] }, tone: { [tone]: range(i, i + k) } })
          if (again) {
            found.add(figure)
            yield { at: ['cut', 'found'], say: named ? `${figure} is in both sets. It is danced once more, but it has its place in the answer.` : `${figure} has been seen before. It comes back, so it goes into the answer.`, vars: { k, i, figure }, dance: look(named ? 'now' : 'good'), seen: { cells: seen, tone: { pair: [figure] } }, found: { cells: found, tone: { [named ? 'now' : 'good']: [figure] } } }
          } else {
            seen.add(figure)
            yield { at: ['cut', 'new'], say: `${figure} is new. Remember it, it may come back.`, vars: { k, i, figure }, dance: look('now'), seen: { cells: seen, tone: { now: [figure] } }, found: { cells: found } }
          }
        }
        yield { at: 'end', say: found.size ? `The window has reached the end. ${list([...found])} ${found.size === 1 ? 'comes' : 'come'} back.` : 'The window is through and nothing came back. The answer is empty.', vars: { k }, dance: { cells: dance }, seen: { cells: seen }, found: { cells: found, tone: { good: [...found] } } }
        return [...found]
      },
      code: {
        python: `
def figures_that_return(dance, k):
    seen, found = set(), set()                #@ begin
    for i in range(len(dance) - k + 1):
        figure = dance[i:i + k]               #@ cut
        if figure in seen:
            found.add(figure)                 #@ found
        else:
            seen.add(figure)                  #@ new
    return list(found)                        #@ end
`,
        js: `
function figuresThatReturn(dance, k) {
  const seen = new Set(), found = new Set();  //@ begin
  for (let i = 0; i + k <= dance.length; i++) {
    const figure = dance.slice(i, i + k);     //@ cut
    if (seen.has(figure)) {
      found.add(figure);                      //@ found
    } else {
      seen.add(figure);                       //@ new
    }
  }
  return [...found];                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] figuresThatReturn(String dance, int k) {
    Set<String> seen = new HashSet<>();       //@ begin
    Set<String> found = new HashSet<>();      //@ begin
    for (int i = 0; i + k <= dance.length(); i++) {
      String figure = dance.substring(i, i + k);   //@ cut
      if (seen.contains(figure)) {
        found.add(figure);                    //@ found
      } else {
        seen.add(figure);                     //@ new
      }
    }
    return found.toArray(new String[0]);      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

vector<string> figuresThatReturn(const string& dance, int k) {
  unordered_set<string> seen, found;          //@ begin
  for (int i = 0; i + k <= (int)dance.size(); i++) {
    string figure = dance.substr(i, k);       //@ cut
    if (seen.count(figure)) {
      found.insert(figure);                   //@ found
    } else {
      seen.insert(figure);                    //@ new
    }
  }
  return {found.begin(), found.end()};        //@ end
}
`,
      },
    },
    {
      id: 'read-as-a-number',
      name: 'Read the window as a number',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each step of the dance changes the number with one small calculation, whatever k is. Only when a figure is named are its k letters cut out. The map holds at most n numbers.',
      idea: [
        'Two neighbouring figures share all steps but two. Cutting out each of them anew reads the same letters again and again.',
        'Let a count as 1, b as 2, up to i as 9. Then a figure is a number: cac is 313. Moving the window means: drop the digit in front, move the others one place up, add the new digit behind. 313 becomes 13, then 131.',
        'Use these numbers as keys and count how often each occurs. When a count becomes exactly 2, name the figure. At 3 and later nothing happens.',
      ],
      right: 'A figure and its number belong together one to one: every step has a digit of its own, and all figures are equally long. So two numbers are equal exactly when the figures are. Dividing by 10ᵏ⁻¹ and keeping the remainder takes away exactly the first digit. And each count is 2 only once.',
      use: 'When the text is long, because numbers are looked up faster than texts and take less memory. The same idea works for any length k if the number is kept small by a remainder.',
      views: { dance: { type: 'row', label: 'dance' }, digits: { type: 'row', label: 'each step as a digit', index: false }, times: { type: 'map', label: 'times: number → how often' } },
      *steps({ dance, k }) {
        const seen = new Map(), found = [], digits = [...dance].map((c) => c.charCodeAt(0) - 96), top = 10 ** (k - 1), n = dance.length
        let number = 0
        const row = (i, tone) => { const from = Math.max(0, i - k + 1), look = { [tone]: range(from, i + 1) }; return { dance: { cells: dance, span: { window: [from, i] }, tone: look }, digits: { cells: digits, tone: { ...look, ...(from ? { gone: [from - 1] } : {}) } } } }
        yield { at: 'begin', say: 'Each kind of step gets a digit: a is 1, b is 2, c is 3 and so on up to i, which is 9.', vars: { k, found }, dance: { cells: dance }, digits: { cells: digits }, times: { pairs: seen } }
        for (let i = 0; i < n; i++) {
          const old = number, digit = digits[i], rest = old % top
          number = rest * 10 + digit
          if (i < k - 1) {
            yield { at: ['move', 'wait'], say: `Take in ${dance[i]} as the digit ${digit}. The number is ${number}, but a figure needs ${k} steps, so go on.`, vars: { k, found, number }, ...row(i, 'now'), times: { pairs: seen } }
            continue
          }
          const full = i >= k
          yield { at: 'move', say: k === 1 ? `The window holds just ${dance[i]}, so the number is ${digit}.` : full ? `Drop the ${digits[i - k]} in front: ${old} becomes ${rest}. Put the new ${digit} behind it: ${number}, that is ${dance.slice(i - k + 1, i + 1)}.` : `Take in ${dance[i]} as the digit ${digit}. The first figure is complete: ${dance.slice(0, k)} is ${number}.`, vars: { k, found, number }, ...row(i, 'now'), times: { pairs: seen } }
          const c = (seen.get(number) ?? 0) + 1, figure = dance.slice(i - k + 1, i + 1)
          seen.set(number, c)
          if (c === 2) found.push(figure)
          yield { at: c === 2 ? ['note', 'second'] : 'note', say: c === 1 ? `${number} has not occurred yet. Note it with a 1.` : c === 2 ? `${number} was there once, now it is ${times(c)}. So ${figure} belongs to the answer.` : `${number} is there ${times(c)} now. It was named at the second time, so nothing happens.`, vars: { k, found, number }, ...row(i, c === 2 ? 'good' : 'now'), times: { pairs: seen, tone: { [c === 2 ? 'good' : 'now']: [number] } } }
        }
        yield { at: 'end', say: found.length ? `The dance is over. ${list(found)} ${found.length === 1 ? 'comes' : 'come'} back.` : 'The dance is over, and no number occurred twice. The answer is empty.', vars: { k, found }, dance: { cells: dance }, digits: { cells: digits }, times: { pairs: seen, tone: { good: [...seen].filter(([, c]) => c > 1).map(([x]) => x) } } }
        return found
      },
      code: {
        python: `
def figures_that_return(dance, k):
    times, found = {}, []                     #@ begin
    top = 10 ** (k - 1)                       #@ begin
    number = 0
    for i, step in enumerate(dance):
        digit = ord(step) - 96
        number = number % top * 10 + digit    #@ move
        if i < k - 1:
            continue                          #@ wait
        times[number] = times.get(number, 0) + 1   #@ note
        if times[number] == 2:
            found.append(dance[i - k + 1:i + 1])   #@ second
    return found                              #@ end
`,
        js: `
function figuresThatReturn(dance, k) {
  const times = new Map(), found = [];        //@ begin
  const top = 10 ** (k - 1);                  //@ begin
  let number = 0;
  for (let i = 0; i < dance.length; i++) {
    const digit = dance.charCodeAt(i) - 96;
    number = number % top * 10 + digit;       //@ move
    if (i < k - 1) continue;                  //@ wait
    const count = (times.get(number) ?? 0) + 1;
    times.set(number, count);                 //@ note
    if (count === 2) {
      found.push(dance.slice(i - k + 1, i + 1));   //@ second
    }
  }
  return found;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] figuresThatReturn(String dance, int k) {
    Map<Integer, Integer> times = new HashMap<>();   //@ begin
    List<String> found = new ArrayList<>();
    int top = 1, number = 0;
    for (int i = 1; i < k; i++) top *= 10;    //@ begin
    for (int i = 0; i < dance.length(); i++) {
      int digit = dance.charAt(i) - 'a' + 1;
      number = number % top * 10 + digit;     //@ move
      if (i < k - 1) continue;                //@ wait
      int count = times.merge(number, 1, Integer::sum);   //@ note
      if (count == 2) {
        found.add(dance.substring(i - k + 1, i + 1));   //@ second
      }
    }
    return found.toArray(new String[0]);      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<string> figuresThatReturn(const string& dance, int k) {
  unordered_map<int, int> times;              //@ begin
  vector<string> found;
  int top = 1, number = 0;
  for (int i = 1; i < k; i++) top *= 10;      //@ begin
  for (int i = 0; i < (int)dance.size(); i++) {
    int digit = dance[i] - 'a' + 1;
    number = number % top * 10 + digit;       //@ move
    if (i < k - 1) continue;                  //@ wait
    int count = ++times[number];              //@ note
    if (count == 2) {
      found.push_back(dance.substr(i - k + 1, k));   //@ second
    }
  }
  return found;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Names a figure again at the third time',
      js: `
function figuresThatReturn(dance, k) {
  const seen = new Set(), found = [];
  for (let i = 0; i + k <= dance.length; i++) {
    const figure = dance.slice(i, i + k);
    if (seen.has(figure)) found.push(figure);
    seen.add(figure);
  }
  return found;
}
`,
    },
    {
      name: 'Cuts the dance into blocks of k steps instead of sliding',
      js: `
function figuresThatReturn(dance, k) {
  const seen = new Set(), found = new Set();
  for (let i = 0; i + k <= dance.length; i += k) {
    const figure = dance.slice(i, i + k);
    if (seen.has(figure)) found.add(figure);
    seen.add(figure);
  }
  return [...found];
}
`,
    },
    {
      name: 'Forgets the last figure',
      js: `
function figuresThatReturn(dance, k) {
  const seen = new Set(), found = new Set();
  for (let i = 0; i < dance.length - k; i++) {
    const figure = dance.slice(i, i + k);
    if (seen.has(figure)) found.add(figure);
    seen.add(figure);
  }
  return [...found];
}
`,
    },
    {
      name: 'Looks for a second copy only behind the end of the first',
      js: `
function figuresThatReturn(dance, k) {
  const found = new Set();
  for (let i = 0; i + k <= dance.length; i++) {
    const figure = dance.slice(i, i + k);
    if (dance.indexOf(figure, i + k) >= 0) found.add(figure);
  }
  return [...found];
}
`,
    },
  ],
  mistakes: [
    { title: 'Naming a figure twice', text: 'With one set you notice that a figure is not new. But that is true at its third time as well. Collect the answer in a set too, or count and name it only when the count becomes 2.', wrong: 'Names a figure again at the third time', shows: { dance: 'bbbb', k: 2 } },
    { title: 'Moving on by k steps', text: 'A figure can begin at any place. If the window jumps from block to block, all figures across a border between two blocks are missed.', wrong: 'Cuts the dance into blocks of k steps instead of sliding', shows: { dance: 'cabdab', k: 2 } },
    { title: 'Stopping one place too early', text: 'The last figure begins at place n − k, and this place counts. With `i < n - k` it is never looked at.', wrong: 'Forgets the last figure', shows: { dance: 'abcab', k: 2 } },
    { title: 'Forbidding shared steps', text: 'Two copies may overlap. In “aba” danced as “ababa”, the last step of the first copy is the first step of the second.', wrong: 'Looks for a second copy only behind the end of the first', shows: { dance: 'ababa', k: 3 } },
    { title: 'Keeping the first digit', text: 'With `number * 10 + digit` alone the number holds all steps since the beginning, not the last k. Then no two numbers are equal, and after ten steps it no longer fits into 32 bits. The remainder by `top` throws out the oldest step.' },
  ],
  questions: [
    { q: 'What if k is 1,000, or any letters may occur?', a: 'Then the number has too many digits. Keep only its remainder by a large number, a fingerprint. Equal pieces still have equal fingerprints. Different ones could, very rarely, meet as well, so compare the letters when it matters.' },
    { q: 'What is this used for?', a: 'In biology for example. A strand of DNA is a text of four letters, and pieces of length k are called k-mers there. Counting them shows which parts of it repeat.' },
    { q: 'How do I find the longest piece that comes back?', a: 'If a piece of 8 letters comes back, so does one of 7. So the length can be found by halving: try a k in the middle and go up or down, depending on whether something was found.' },
    { q: 'Why are there n − k + 1 figures?', a: 'The first one begins at place 0, the last one at n − k, because k steps have to follow from there on. From 0 to n − k there are n − k + 1 places. For ten steps and k = 3 that is 8.' },
  ],
  related: ['longest-piece-that-occurs-twice', 'fingerprint-of-a-text', 'does-a-value-occur-twice', 'different-values-in-every-window'],
}
