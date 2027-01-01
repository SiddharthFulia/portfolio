const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const dotted = (n) => (n === 0 ? 'no dot' : n === 1 ? 'one dot' : `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? n} dots`)
const people = (text) => (text.match(/\.*\d+/g) ?? []).map((t) => { const number = t.replace(/^\.+/, ''); return [t.length - number.length, Number(number)] })
const row = (list) => ({ rows: [list.map(([d]) => d), list.map(([, v]) => v)], left: ['dots', 'office'] })
// A note of exactly n signs. pick(k) says how many calls person k makes, counted one level after the other.
function typed(r, n, pick) {
  const calls = [[]], deep = [0]
  let left = n - 1
  for (let k = 0; k < calls.length; k++) {
    for (let c = Math.max(pick(k), k === calls.length - 1 ? 1 : 0); c > 0 && left >= deep[k] + 2; c--) { calls[k].push(calls.length); calls.push([]); deep.push(deep[k] + 1); left -= deep[k] + 2 }
  }
  // Signs that are left over become further digits.
  const digits = calls.map(() => 1), words = [], open = [0]
  for (const k of r.shuffle(range(0, calls.length))) while (left && digits[k] < 6) { digits[k]++; left-- }
  while (open.length) {
    const k = open.pop(), low = digits[k] === 1 ? 0 : 10 ** (digits[k] - 1)
    words.push('.'.repeat(deep[k]) + r.int(low, 10 ** digits[k] - 1))
    open.push(...[...calls[k]].reverse())
  }
  return words.join('')
}

export default {
  rank: 12011,
  title: 'Tree from a text with depths',
  known: ['preorder traversal'],
  also: ['recover a tree from preorder traversal', 'build a binary tree from dashes', 'indented outline to tree', 'parse a tree from a string'],
  level: 'medium',
  sections: ['stacks-and-queues', 'strings'],
  parts: { 'binary-trees': 'flatten-and-rebuild' },
  tags: ['tree', 'stack', 'simulation', 'recursion'],
  topics: ['trees', 'stacks'],
  about: 'A phone chain is noted on one line, with dots for the number of calls. Build the tree of who calls whom.',

  task: [
    'If a shop closes early, the news goes through a phone chain. The first person calls at most two others, each of these again calls at most two, and so on. The chain is noted on a single line. Every person stands there with the number of the office, and in front of it stands **one dot for each call** it takes until the news arrives.',
    'The line begins with the first person, without a dot. Behind every person come first all those who hear the news through the first call of this person, and then all those who hear it through the second call.',
    'You get this line as `text`. Return the chain as a tree: whoever gets the first call hangs on the left, whoever gets the second call on the right. Somebody who makes only one call has nobody on the right. Several people can sit in the same office.',
  ],
  call: {
    name: 'phoneChain',
    takes: { text: { type: 'string', label: 'The note', least: 1, upTo: 200000, most: 24, letters: '0-9.' } },
    gives: 'tree',
    valid({ text }) {
      if (!/^\d+(\.+\d+)*$/.test(text)) return 'The note begins and ends with a number, and between two numbers stand dots.'
      if (/(^|\.)0\d/.test(text)) return 'A number has no 0 in front.'
      if (/\d{7}/.test(text)) return 'The numbers have at most six digits.'
      const calls = []
      for (const [d, v] of people(text)) {
        if (d > calls.length) return `Nobody is there who could call ${v}: it has ${dotted(d)}, and the one before it only ${dotted(calls.length - 1)}.`
        if (d && ++calls[d - 1] > 2) return `${v} would get the third call of the same person.`
        calls.length = d
        calls.push(0)
      }
      return undefined
    },
  },
  examples: [
    { in: { text: '5.21..4..30.7..12...3' }, out: [5, 21, 7, 4, 30, 12, null, null, null, null, null, 3], why: '5 calls 21 and 7, they have one dot. 21 calls 4 and 30. 7 calls only 12, and 12 calls only 3, so both hang on the left.' },
    { in: { text: '9.40..8...15.3' }, out: [9, 40, 3, 8, null, null, null, 15], why: '9 calls 40, who calls 8, who calls 15. The 3 has a single dot again, so it hangs below the 9, on the right.' },
    { in: { text: '80' }, out: [80], why: 'Without dots there is only the first person, and 80 is a single number.' },
  ],
  limits: [
    { is: '1 to 200,000 signs', so: 'One pass is enough. Dots are signs too: 600 people one below the other already take about 180,000 dots, so a recursion does not get too deep.' },
    { is: 'Office numbers from 0 to 999,999', so: 'A number can have several digits, and 0 is a number like any other.', met: ({ text }) => /(^|\.)0(\.|$)/.test(text) && /\d{6}/.test(text) },
    { is: 'The note is always complete and right', so: 'Nobody gets three calls out of one person, and no level is left out on the way down.' },
  ],
  hints: [
    'First cut the line into people. What do you know about each one, and where does its number end?',
    'You have just read somebody with three dots. Which of the people before can have called this one? How many dots do they have?',
    'Keep the people on the way from the first one to the last one you read. If the next one has two dots, how many of them still count?',
  ],
  asks: {
    views: { note: { type: 'grid', label: 'the note, cut into people' }, tree: { type: 'tree', label: 'who calls whom' } },
    *steps({ text }) {
      const list = people(text), kids = [[1, 4], [2, 3], [null, null], [null, null], [5, null], [6, null], [null, null]]
      const draw = (say, now, upTo, more = {}) => ({ say, note: { ...row(list), tone: { now: now.flatMap((i) => [[0, i], [1, i]]), ...more } }, tree: { cells: list.slice(0, upTo).map(([, v]) => v), kids: kids.slice(0, upTo).map((k) => k.map((x) => (x !== null && x < upTo ? x : null))), root: 0, tone: { now } } })
      yield draw('5 has no dot and is the first person. 21 has one dot, so 5 has called there.', [0, 1], 2)
      yield draw('4 and 30 have two dots each. Both hear the news from 21, first 4, then 30.', [2, 3], 4)
      yield draw('7 has only one dot again. This is the second call of 5, so it hangs on the right.', [4], 5)
      yield draw('12 is two calls away and 3 three calls. Both are the only call of somebody, so they hang on the left.', [5, 6], 7)
    },
  },
  hidden: [
    { name: 'Office 0 alone', in: { text: '0' }, breaks: 'Code that takes a 0 for nothing. The first person sits in office 0 and calls nobody.' },
    { name: 'Office 0 gets the first call', in: { text: '4.0.6' }, breaks: 'Asking for the number when you mean the person. The left side of 4 is taken, by somebody in office 0.', catches: ['Takes office 0 for an empty side'] },
    { name: 'Long numbers', in: { text: '10.200..3000.45' }, breaks: 'Reading one digit at a time as a person of its own.', catches: ['Takes every digit for a person'] },
    { name: 'All the way back', in: { text: '1.2..3...4....5.6' }, breaks: 'Going back by one person only. After 5, with four dots, comes the second call of the very first person.', catches: ['Goes back by one person at most'] },
    { name: 'Two calls and the end', in: { text: '1.2.3' }, breaks: 'Forgetting the second side. 2 and 3 both have one dot, and only one of them can hang on the left.', catches: ['Writes the second call over the first one'] },
    { name: 'One office for all', in: { text: '7.7..7..7.7..7' }, breaks: 'Finding people by their number. Six people sit in office 7, and each has a place of its own.', catches: ['Looks for people by their number'] },
    { name: 'Up and down', in: { text: '9.1..2...3...4..5.6..0' }, breaks: 'Keeping one person too many on the way back. Then 4 would hang below 3 and 5 below 4.', catches: ['Keeps one person too many'] },
    { name: 'Largest size, one line', size: 200000, make: (r, n) => ({ text: typed(r, n, () => 1) }), breaks: 'A way of more than 600 people that only gets longer. Whoever searches it from the front for each new one needs patience.' },
    { name: 'Largest size, two calls each', size: 200000, make: (r, n) => ({ text: typed(r, n, () => 2) }), breaks: 'Many thousand people with few dots. The way is cut back for every second one, often by many places at once.', catches: ['Goes back by one person at most', 'Writes the second call over the first one'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Ways back of every length, and numbers of up to six digits in between.', catches: ['Keeps one person too many', 'Looks for people by their number'] },
    { name: 'Largest size, first call far down', size: 200000, make: (r, n) => ({ text: typed(r, n, (k) => (k === 0 || k % 2 ? 2 : 0)) }), breaks: 'All first calls come before the second ones. In the second half of the text every person is one level higher than the one before.', catches: ['Goes back by one person at most'] },
  ],
  random: (r, n = r.int(1, 24)) => ({ text: n > 24 ? typed(r, n, () => r.pick([0, 1, 1, 2, 2, 2])) : typed(r, n, () => r.pick([0, 1, 1, 2, 2])) }),
  worst: (n) => { let text = '1'; for (let d = 1; text.length + d + 1 <= n; d++) text += '.'.repeat(d) + (d % 10); return { text } },

  approaches: [
    {
      id: 'cut-into-parts',
      name: 'Cut the list into one part for each call',
      time: 'O(n)', space: 'O(n)',
      cost: 'n is the number of signs. Each person is looked at once for everybody above it, which is as often as it has dots. All dots together are fewer than n.',
      idea: [
        'Write down for each person how many dots and which number it has. Somebody stands at the front of this list, and everything behind belongs to the two calls.',
        'The calls of this person have exactly one dot more. Look for them in the list: the first one begins the left part, the second one begins the right part. Each part is again a list with one person in front, so the same function can build it.',
      ],
      right: 'Behind a person come all people of its first call and then all of its second one. Those who were called directly have one dot more, all others in the parts have at least two more. So a person with one dot more always begins a part, and nobody else does. The parts get shorter with every call, and in the end each holds one person.',
      use: 'When the parts of a text are described by the text itself: outlines, tables of contents, files in folders.',
      views: { note: { type: 'grid', label: 'the people, the part looked at in colour' }, tree: { type: 'tree', label: 'built so far' } },
      *steps({ text }) {
        const list = people(text), kids = list.map(() => [null, null]), known = new Set()
        const draw = (at, say, part, now, calls) => ({ at, say, vars: {}, note: { ...row(list), tone: { now: now.map((i) => [1, i]), pair: calls.flatMap((i) => [[0, i], [1, i]]), kept: part.filter((i) => !now.includes(i) && !calls.includes(i)).map((i) => [1, i]) } }, tree: { cells: list.map(([, v], i) => (known.has(i) ? v : null)), kids: kids.map((k) => [...k]), root: known.size ? 0 : null, tone: { now } } })
        yield draw('split', `Read the line: ${list.length === 1 ? 'one person' : `${list.length} people`}, each with its number of dots.`, [], [], [])
        function* build(start, end, side) {
          const [dots, number] = list[start], calls = range(start + 1, end).filter((i) => list[i][0] === dots + 1)
          known.add(start)
          if (side) kids[side[0]][side[1]] = start
          yield draw(['make', ...(calls.length ? ['seek', 'left'] : []), ...(calls.length > 1 ? ['right'] : [])], `${number} ${end - start === 1 ? 'is alone in its part and calls nobody.' : `is in front of ${end - start - 1 === 1 ? 'one other' : `${end - start - 1} others`}. ${calls.length === 1 ? `Only ${list[calls[0]][1]} has` : `${list[calls[0]][1]} and ${list[calls[1]][1]} have`} one dot more${calls.length === 1 ? ': one call, to the left.' : ', so a part begins at each of them.'}`}`, range(start, end), [start], calls)
          for (const [k, i] of calls.entries()) yield* build(i, calls[k + 1] ?? end, [start, k])
        }
        yield* build(0, list.length)
        yield { ...draw('end', 'Every part is down to one person, and the tree is complete.', [], [], []), tree: { cells: list.map(([, v]) => v), kids, root: 0, tone: { good: range(0, list.length) } } }
        const out = [], waiting = [0]
        for (const i of waiting) { out.push(i === null ? null : list[i][1]); if (i !== null) waiting.push(...kids[i]) }
        while (out.at(-1) === null) out.pop()
        return out
      },
      code: {
        python: `
import re

def phone_chain(text):
    found = re.findall(r"(\\.*)(\\d+)", text)                          #@ split
    people = [(len(dots), int(number)) for dots, number in found]    #@ split

    def build(start, end):
        dots, number = people[start]
        person = TreeNode(number)                                    #@ make
        calls = []
        for i in range(start + 1, end):
            if people[i][0] == dots + 1:                             #@ seek
                calls.append(i)
        calls.append(end)
        if len(calls) > 1:
            person.left = build(calls[0], calls[1])                  #@ left
        if len(calls) > 2:
            person.right = build(calls[1], calls[2])                 #@ right
        return person

    return build(0, len(people))                                     #@ end
`,
        js: `
function phoneChain(text) {
  const people = text.match(/\\.*\\d+/g).map((word) => {               //@ split
    const number = word.replaceAll(".", "");                         //@ split
    return [word.length - number.length, Number(number)];            //@ split
  });
  function build(start, end) {
    const [dots, number] = people[start];
    const person = new TreeNode(number), calls = [];                 //@ make
    for (let i = start + 1; i < end; i++) {
      if (people[i][0] === dots + 1) calls.push(i);                  //@ seek
    }
    calls.push(end);
    if (calls.length > 1) {
      person.left = build(calls[0], calls[1]);                       //@ left
    }
    if (calls.length > 2) {
      person.right = build(calls[1], calls[2]);                      //@ right
    }
    return person;
  }
  return build(0, people.length);                                    //@ end
}
`,
        java: `
import java.util.*;
import java.util.regex.*;

class Solution {
  static TreeNode phoneChain(String text) {
    List<int[]> people = new ArrayList<>();
    Matcher word = Pattern.compile("(\\\\.*)(\\\\d+)").matcher(text);      //@ split
    while (word.find()) {
      int number = Integer.parseInt(word.group(2));                  //@ split
      people.add(new int[] {word.group(1).length(), number});        //@ split
    }
    return build(people, 0, people.size());                          //@ end
  }

  static TreeNode build(List<int[]> people, int start, int end) {
    int dots = people.get(start)[0];
    TreeNode person = new TreeNode(people.get(start)[1]);            //@ make
    List<Integer> calls = new ArrayList<>();
    for (int i = start + 1; i < end; i++) {
      if (people.get(i)[0] == dots + 1) calls.add(i);                //@ seek
    }
    calls.add(end);
    if (calls.size() > 1) {
      person.left = build(people, calls.get(0), calls.get(1));       //@ left
    }
    if (calls.size() > 2) {
      person.right = build(people, calls.get(1), calls.get(2));      //@ right
    }
    return person;
  }
}
`,
        cpp: `
#include <string>
#include <utility>
#include <vector>
using namespace std;

TreeNode* build(const vector<pair<int, int>>& people, int start, int end) {
  auto [dots, number] = people[start];
  TreeNode* person = new TreeNode(number);                           //@ make
  vector<int> calls;
  for (int i = start + 1; i < end; i++) {
    if (people[i].first == dots + 1) calls.push_back(i);             //@ seek
  }
  calls.push_back(end);
  if (calls.size() > 1) {
    person->left = build(people, calls[0], calls[1]);                //@ left
  }
  if (calls.size() > 2) {
    person->right = build(people, calls[1], calls[2]);               //@ right
  }
  return person;
}

TreeNode* phoneChain(const string& text) {
  vector<pair<int, int>> people;
  for (size_t i = 0; i < text.size();) {
    int dots = 0, number = 0;
    while (text[i] == '.') dots++, i++;                              //@ split
    while (i < text.size() && text[i] != '.') {
      number = number * 10 + (text[i++] - '0');                      //@ split
    }
    people.push_back({dots, number});                                //@ split
  }
  return build(people, 0, people.size());                            //@ end
}
`,
      },
    },
    {
      id: 'cut-back-the-way',
      name: 'Keep the way to the last person',
      time: 'O(n)', space: 'O(h)',
      cost: 'Every sign is read once. Each person is put on the way once and taken off at most once, and the way is never longer than the chain is high.',
      idea: [
        'Read one person after the other and remember the way on which the news came to the last one: the first person, whoever was called there, and so on. Count its places from 0: at place 0 stands somebody with no dot, at place 1 somebody with one dot, at place 2 somebody with two.',
        'The next person has, for example, two dots. Whoever called it has one dot and stands at place 1, counted from 0. All people behind that place are done, nobody will be called by them any more. So **cut the way back to as many people as the new one has dots**. The last one left is the caller.',
        'If the left side of the caller is still free, this is the first call, otherwise the second. Then the new person goes to the end of the way.',
      ],
      right: 'Everybody who comes after a person with the same number of dots or more, and is not reached through it, comes after all that it reaches. So as soon as somebody with d dots appears, all people on the way with d dots or more are finished for good. Those with fewer dots are the callers above, one for each number of dots. The one with d − 1 dots was the last of its kind in the text, and it is the caller.',
      use: 'For each text that shows levels by indenting: lists in a document, folders, programs in Python. It needs one pass and only the current way in memory.',
      views: { note: { type: 'grid', label: 'the people in the text' }, way: { type: 'row', label: 'the way, place = number of dots' }, tree: { type: 'tree', label: 'built so far' } },
      *steps({ text }) {
        const list = people(text), kids = [], way = [], high = Math.max(...list.map(([d]) => d)) + 1
        const draw = (at, say, upTo, now, more = {}) => ({ at, say, vars: more.vars ?? {}, note: { ...row(list), tone: { now: now === null ? [] : [[0, now], [1, now]], kept: range(0, now ?? 0).map((i) => [1, i]) } }, way: { cells: range(0, high).map((i) => (way[i] === undefined ? '' : list[way[i]][1])), tone: more.way ?? {} }, tree: { cells: list.slice(0, upTo).map(([, v]) => v), kids: kids.map((k) => [...k]), root: upTo ? 0 : null, tone: more.tree ?? {} } })
        for (const [i, [dots, number]] of list.entries()) {
          const gone = way.slice(dots)
          if (gone.length) yield draw(['read', 'dots', 'cut'], `${number} has ${dotted(dots)}, so only ${dots === 1 ? 'the first person of the way counts' : `the first ${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][dots] ?? dots} people of the way count`}. ${and(gone.map((k) => list[k][1]))} ${gone.length === 1 ? 'is' : 'are'} done.`, i, i, { vars: { dots, number }, way: { gone: range(dots, dots + gone.length), good: [dots - 1] }, tree: { now: [way[dots - 1]], kept: gone } })
          way.length = dots
          const caller = way.at(-1), side = caller === undefined ? -1 : kids[caller][0] === null ? 0 : 1
          if (side >= 0) kids[caller][side] = i
          kids.push([null, null])
          way.push(i)
          yield draw([...(gone.length ? [] : dots ? ['read', 'dots', 'cut'] : ['read', 'cut']), ...(side < 0 ? [] : [side ? 'right' : 'left']), 'hang'], side < 0 ? `${number} has no dot and begins the chain.` : `${list[caller][1]} calls ${number}${gone.length ? '' : `, which has ${dotted(dots)}`}. ${side ? 'The left side is taken, so this is the second call.' : 'It is the first call, on the left.'}`, i + 1, i, { vars: { dots, number }, way: { now: [dots], ...(side < 0 ? {} : { good: [dots - 1] }) }, tree: { now: [i], ...(side < 0 ? {} : { good: [caller] }) } })
        }
        yield draw('end', `The text is read. The tree hangs on ${list[0][1]}, the first person.`, list.length, null, { tree: { good: range(0, list.length) } })
        const out = [], waiting = [0]
        for (const i of waiting) { out.push(i === null ? null : list[i][1]); if (i !== null) waiting.push(...kids[i]) }
        while (out.at(-1) === null) out.pop()
        return out
      },
      code: {
        python: `
def phone_chain(text):
    way, i = [], 0
    while i < len(text):
        dots = number = 0
        while text[i] == ".":                                #@ read
            dots += 1                                        #@ dots
            i += 1
        while i < len(text) and text[i] != ".":              #@ read
            number = number * 10 + int(text[i])              #@ read
            i += 1
        person = TreeNode(number)
        del way[dots:]                                       #@ cut
        if way and way[-1].left is None:
            way[-1].left = person                            #@ left
        elif way:
            way[-1].right = person                           #@ right
        way.append(person)                                   #@ hang
    return way[0]                                            #@ end
`,
        js: `
function phoneChain(text) {
  const way = [];
  let i = 0;
  while (i < text.length) {
    let dots = 0, number = 0;
    for (; text[i] === "."; i++) dots++;                     //@ read dots
    for (; i < text.length && text[i] !== "."; i++) {        //@ read
      number = number * 10 + Number(text[i]);                //@ read
    }
    const person = new TreeNode(number);
    way.length = dots;                                       //@ cut
    const caller = way[dots - 1];
    if (caller && !caller.left) {
      caller.left = person;                                  //@ left
    } else if (caller) {
      caller.right = person;                                 //@ right
    }
    way.push(person);                                        //@ hang
  }
  return way[0];                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode phoneChain(String text) {
    List<TreeNode> way = new ArrayList<>();
    int i = 0;
    while (i < text.length()) {
      int dots = 0, number = 0;
      for (; text.charAt(i) == '.'; i++) dots++;             //@ read dots
      for (; i < text.length() && text.charAt(i) != '.'; i++) {     //@ read
        number = number * 10 + (text.charAt(i) - '0');       //@ read
      }
      TreeNode person = new TreeNode(number);
      while (way.size() > dots) way.remove(way.size() - 1);  //@ cut
      TreeNode caller = dots == 0 ? null : way.get(dots - 1);
      if (caller != null && caller.left == null) {
        caller.left = person;                                //@ left
      } else if (caller != null) {
        caller.right = person;                               //@ right
      }
      way.add(person);                                       //@ hang
    }
    return way.get(0);                                       //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

TreeNode* phoneChain(const string& text) {
  vector<TreeNode*> way;
  size_t i = 0;
  while (i < text.size()) {
    int dots = 0, number = 0;
    for (; text[i] == '.'; i++) dots++;                      //@ read dots
    for (; i < text.size() && text[i] != '.'; i++) {         //@ read
      number = number * 10 + (text[i] - '0');                //@ read
    }
    TreeNode* person = new TreeNode(number);
    way.resize(dots);                                        //@ cut
    TreeNode* caller = way.empty() ? nullptr : way.back();
    if (caller && !caller->left) {
      caller->left = person;                                 //@ left
    } else if (caller) {
      caller->right = person;                                //@ right
    }
    way.push_back(person);                                   //@ hang
  }
  return way[0];                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps one person too many',
      js: `
function phoneChain(text) {
  const way = [];
  for (const word of text.match(/\\.*\\d+/g)) {
    const number = word.replaceAll(".", ""), dots = word.length - number.length, person = new TreeNode(Number(number));
    way.length = Math.min(way.length, dots + 1);
    const caller = way[way.length - 1];
    if (caller && !caller.left) caller.left = person;
    else if (caller) caller.right = person;
    way.push(person);
  }
  return way[0];
}
`,
    },
    {
      name: 'Takes every digit for a person',
      js: `
function phoneChain(text) {
  const way = [];
  let dots = 0;
  for (const sign of text) {
    if (sign === ".") { dots++; continue; }
    const person = new TreeNode(Number(sign));
    way.length = Math.min(way.length, dots);
    const caller = way[way.length - 1];
    if (caller && !caller.left) caller.left = person;
    else if (caller) caller.right = person;
    way.push(person);
    dots = 0;
  }
  return way[0];
}
`,
    },
    {
      name: 'Goes back by one person at most',
      js: `
function phoneChain(text) {
  const way = [];
  for (const word of text.match(/\\.*\\d+/g)) {
    const number = word.replaceAll(".", ""), dots = word.length - number.length, person = new TreeNode(Number(number));
    if (way.length > dots) way.pop();
    const caller = way[way.length - 1];
    if (caller && !caller.left) caller.left = person;
    else if (caller) caller.right = person;
    way.push(person);
  }
  return way[0];
}
`,
    },
    {
      name: 'Writes the second call over the first one',
      js: `
function phoneChain(text) {
  const way = [];
  for (const word of text.match(/\\.*\\d+/g)) {
    const number = word.replaceAll(".", ""), dots = word.length - number.length, person = new TreeNode(Number(number));
    way.length = dots;
    if (dots > 0) way[dots - 1].left = person;
    way.push(person);
  }
  return way[0];
}
`,
    },
    {
      name: 'Looks for people by their number',
      js: `
function phoneChain(text) {
  const way = [], known = new Map();
  for (const word of text.match(/\\.*\\d+/g)) {
    const digits = word.replaceAll(".", ""), dots = word.length - digits.length, number = Number(digits);
    if (!known.has(number)) known.set(number, { value: number, calls: [] });
    way.length = dots;
    if (dots > 0) known.get(way[dots - 1]).calls.push(number);
    way.push(number);
  }
  const build = (number, seen) => {
    const person = new TreeNode(number), [left, right] = known.get(number).calls;
    if (left !== undefined && !seen.has(left)) person.left = build(left, new Set([...seen, left]));
    if (right !== undefined && !seen.has(right)) person.right = build(right, new Set([...seen, right]));
    return person;
  };
  return build(way[0], new Set([way[0]]));
}
`,
    },
    {
      name: 'Takes office 0 for an empty side',
      js: `
function phoneChain(text) {
  const way = [];
  for (const word of text.match(/\\.*\\d+/g)) {
    const number = word.replaceAll(".", ""), dots = word.length - number.length, person = new TreeNode(Number(number));
    way.length = dots;
    const caller = way[dots - 1];
    if (caller && !caller.left?.value) caller.left = person;
    else if (caller) caller.right = person;
    way.push(person);
  }
  return way[0];
}
`,
    },
  ],
  mistakes: [
    { title: 'Cutting back one person too few', text: 'Somebody with two dots has two people above, at the places 0 and 1, counted from 0. So the way keeps exactly as many people as there are dots. If you keep one more, the new person hangs below somebody who should be next to it.', wrong: 'Keeps one person too many', shows: { text: '9.1..2...3...4..5.6..0' } },
    { title: 'Going back step by step', text: 'After the last person far down, the next one can be near the beginning again. Cut by the number of dots, in a loop or at once, not by one.', wrong: 'Goes back by one person at most', shows: { text: '1.2..3...4....5.6' } },
    { title: 'Forgetting what stands at the end', text: 'If you finish a person when the next dot comes, the last one is never finished: no dot follows it. Read all digits in a loop of their own, or finish once more after the text.' },
    { title: 'Mixing up 0 and nobody', text: 'An office with the number 0 is a person like all others. Ask whether a node hangs there, not whether its number is something.', wrong: 'Takes office 0 for an empty side', shows: { text: '4.0.6' } },
    { title: 'Keeping people in a table by number', text: 'The same office can appear many times. Keep the nodes themselves on the way, not their numbers.', wrong: 'Looks for people by their number', shows: { text: '7.7..7..7.7..7' } },
  ],
  questions: [
    { q: 'Can left and right be told without looking at the caller?', a: 'Yes. If a person has more dots than the one before it, it is the first call of that one and hangs on the left. In all other cases something of the same caller was read before, so it hangs on the right.' },
    { q: 'What if an only child could hang on the right as well?', a: 'Then the text would not tell on which side. You would have to mark the empty side, for example with an extra sign, as in a text that notes every gap.' },
    { q: 'Is it bad to search the caller backwards in a list of all people?', a: 'No, it is fine here. On the way back you pass only people who have at least as many dots as the new one. Each person is passed at most once for every dot it has. So all searches together take no longer than reading the text.' },
    { q: 'How would I write such a note from a tree?', a: 'Visit the person, then the left side, then the right side, and hand the number of dots down, one more each time. This order is called preorder.' },
  ],
  related: ['write-a-tree-as-text-and-back', 'rebuild-a-tree-from-two-walks', 'preorder-walk-of-a-tree'],
}
