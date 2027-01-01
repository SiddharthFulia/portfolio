const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (x) => (x === ' ' ? 'space' : x)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const LETTERS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i))

export default {
  rank: 104,
  title: 'First letter that occurs only once',
  also: ['first non-repeating character', 'first unique character in a string', 'first unique letter'],
  level: 'easy',
  sections: ['strings'],
  tags: ['counting', 'hash map', 'queue'],
  topics: ['hash-tables', 'queues'],
  about: 'Find the place of the first letter in a text that appears nowhere else in it.',

  task: [
    'You get a `text`. Some of its letters may occur several times, others only once. Find the first letter from the left that occurs exactly once in the whole text.',
    'Return its place, counted from 0. If there is no such letter, return -1. Upper and lower case count as different letters, and a space is a letter like any other.',
  ],
  call: {
    name: 'firstSingle',
    takes: { text: { type: 'string', label: 'Text', least: 0, upTo: 100000, most: 12 } },
    gives: 'int',
  },
  examples: [
    { in: { text: 'teeter' }, out: 5, why: 't occurs twice and e three times. Only the r at place 5 stands alone.' },
    { in: { text: 'puppet' }, out: 1, why: 'u, e and t all occur once. The u comes first in the text, at place 1.' },
    { in: { text: 'mama' }, out: -1, why: 'Both letters occur twice, so there is none to find.' },
    { in: { text: 'Dad' }, out: 0, why: 'D and d are different letters. So the D at place 0 occurs only once.' },
  ],
  limits: [
    { is: '0 to 100,000 letters', so: 'Reading the whole text again for every letter would be up to 10 billion steps.' },
    { is: 'Letters, digits, signs and spaces, 95 different ones', so: 'So 95 counters at most, however long the text is.', met: ({ text }) => new Set(text).size === 95 },
  ],
  hints: [
    'When you stand at a letter, a copy can still follow, but it can also have been there before. What do you have to know about the whole text?',
    'Find that out for all letters in one walk, before you look for the answer.',
    'The question is which of the single letters comes first in the text. In which order should the second walk go?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' } },
    *steps({ text }) {
      const draw = (say, tone = {}, at) => ({ say, text: { cells: text, tone, at: at ?? {} } })
      yield draw('You get a text and look for a letter that occurs in it only once.')
      yield draw('t stands at two places, so it is not the one.', { bad: [0, 3] })
      yield draw('Nor is e. After the last e no other e follows, but there are two before it, and they count too.', { bad: [1, 2, 4] })
      yield draw('r occurs once. If there were several such letters, the one furthest to the left would count.', { good: [5] })
      yield draw('Asked for is its place, not the letter: 5. If all letters had copies, the answer would be -1.', { good: [5] }, { place: 5 })
    },
  },
  cases: [
    { name: 'Empty text', in: { text: '' } },
    { name: 'One letter', in: { text: 'z' } },
    { name: 'The first letter is the one', in: { text: 'melee' } },
    { name: 'The copy comes much later', in: { text: 'abcdeabd' } },
    { name: 'One letter three times', in: { text: 'eeel' } },
    { name: 'Three times each', in: { text: 'ababab' } },
    { name: 'Upper and lower case', in: { text: 'aAaBb' } },
    { name: 'Spaces and signs', in: { text: 'to do: to' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 12)) {
    if (n <= 20) return { text: r.word(n, r.pick(['abc', 'abcdef', 'zyxwvuts'])) }
    // 94 letters many times, and the last one only once
    const letters = r.shuffle(LETTERS), text = [...r.word(n, letters.slice(1))]
    text[r.int(n >> 1, n - 1)] = letters[0]
    return { text: text.join('') }
  },
  worst: (n) => ({ text: `${'a'.repeat(n >> 1)}${'b'.repeat(Math.max(0, n - (n >> 1) - 1))}c` }),

  approaches: [
    {
      id: 'look-for-a-copy',
      name: 'Look for a copy of each letter',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each letter the text is read from the start until a copy turns up. In a text such as aaaabbbbc every b has to pass all the a first.',
      idea: [
        'Take the letters from left to right. For each one, look through the whole text for another place with the same letter.',
        'The first letter for which there is no such place is the answer. If every letter has a copy, the answer is -1.',
      ],
      right: 'A letter is taken as the answer only after the whole text has been compared with it, to the left as well as to the right. And since the letters are tried from left to right, the first that passes is the leftmost one.',
      use: 'Good for a word or two, and it needs no memory. For long texts count instead.',
      views: { text: { type: 'row', label: 'text' } },
      *steps({ text }) {
        for (let i = 0; i < text.length; i++) {
          const x = name(text[i]), look = (tone, at = {}) => ({ cells: text, at: { i, ...at }, tone: { gone: range(0, i), ...tone } })
          yield { at: 'take', say: `Take the ${x} at place ${i}. Is there another ${x} anywhere?`, vars: { i }, text: look({ now: [i] }) }
          const j = [...text].findIndex((y, k) => k !== i && y === text[i])
          if (j < 0) {
            yield { at: 'found', say: `No, neither before nor after it. This is the first single letter, the answer is ${i}.`, vars: { i }, text: look({ good: [i] }) }
            return i
          }
          yield { at: 'copy', say: `Yes, at place ${j}${j < i ? ', to the left' : ''}. So ${x} is out.`, vars: { i, j }, text: look({ now: [i], bad: [j] }, { j }) }
        }
        yield { at: 'none', say: text ? 'Every letter has a copy somewhere. The answer is -1.' : 'The text is empty, so there is no letter to find. The answer is -1.', text: { cells: text, tone: { gone: range(0, text.length) } } }
        return -1
      },
      code: {
        python: `
def first_single(text):
    for i in range(len(text)):                      #@ take
        single = True
        for j in range(len(text)):
            if j != i and text[j] == text[i]:       #@ copy
                single = False                      #@ copy
                break
        if single:
            return i                                #@ found
    return -1                                       #@ none
`,
        js: `
function firstSingle(text) {
  for (let i = 0; i < text.length; i++) {           //@ take
    let single = true;
    for (let j = 0; j < text.length; j++) {
      if (j !== i && text[j] === text[i]) {         //@ copy
        single = false;                             //@ copy
        break;
      }
    }
    if (single) return i;                           //@ found
  }
  return -1;                                        //@ none
}
`,
        java: `
class Solution {
  static int firstSingle(String text) {
    for (int i = 0; i < text.length(); i++) {       //@ take
      boolean single = true;
      for (int j = 0; j < text.length(); j++) {
        if (j != i && text.charAt(j) == text.charAt(i)) {   //@ copy
          single = false;                           //@ copy
          break;
        }
      }
      if (single) return i;                         //@ found
    }
    return -1;                                      //@ none
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int firstSingle(const string& text) {
  int n = text.size();
  for (int i = 0; i < n; i++) {                     //@ take
    bool single = true;
    for (int j = 0; j < n; j++) {
      if (j != i && text[j] == text[i]) {           //@ copy
        single = false;                             //@ copy
        break;
      }
    }
    if (single) return i;                           //@ found
  }
  return -1;                                        //@ none
}
`,
      },
    },
    {
      id: 'count-first',
      name: 'Count first, then walk again',
      time: 'O(n)', space: 'O(k)',
      cost: 'Two walks over the text with one step per letter. The map has one entry for each of the k different letters.',
      idea: [
        'While you read the text for the first time, you cannot know yet whether a copy is still to come. So do not decide anything in this walk, only count each letter.',
        'Then go through the text a second time from the left. The first letter whose counter is 1 is the answer.',
      ],
      right: 'After the first walk the counters are final: a 1 means that the letter occurs nowhere else, before or after. The second walk follows the order of the text and not the order of the map, so the first 1 it meets belongs to the leftmost single letter.',
      use: 'The usual answer whenever the whole text is there from the beginning.',
      views: { text: { type: 'row', label: 'text' }, count: { type: 'map', label: 'count: how often each letter occurs' } },
      *steps({ text }) {
        const count = new Map()
        yield { at: 'begin', say: 'Nothing is counted yet.', text: { cells: text }, count: { pairs: [] } }
        const shown = () => [...count].map(([x, n]) => [name(x), n])
        for (let i = 0; i < text.length; i++) {
          const x = text[i], n = (count.get(x) ?? 0) + 1
          count.set(x, n)
          yield { at: 'count', say: n === 1 ? `Place ${i}: the first ${name(x)}. Its counter becomes 1.` : `Place ${i}: ${name(x)} again. Its counter goes up to ${n}.`, vars: { i }, text: { cells: text, at: { i }, tone: { kept: range(0, i), now: [i] } }, count: { pairs: shown(), tone: { now: [name(x)] } } }
        }
        for (let i = 0; i < text.length; i++) {
          const x = text[i], n = count.get(x)
          yield { at: n === 1 ? ['walk', 'found'] : 'walk', say: n === 1 ? `Place ${i}: ${name(x)} occurs once, and all letters before it occur more often. The answer is ${i}.` : `${i ? `Place ${i}` : 'Back to place 0'}: ${name(x)} occurs ${times(n)}, so go on.`, vars: { i }, text: { cells: text, at: { i }, tone: { gone: range(0, i), [n === 1 ? 'good' : 'bad']: [i] } }, count: { pairs: shown(), tone: { [n === 1 ? 'good' : 'bad']: [name(x)] } } }
          if (n === 1) return i
        }
        yield { at: 'none', say: 'No counter stands at 1, so there is no single letter. The answer is -1.', text: { cells: text, tone: { gone: range(0, text.length) } }, count: { pairs: shown() } }
        return -1
      },
      code: {
        python: `
def first_single(text):
    count = {}                                  #@ begin
    for letter in text:
        count[letter] = count.get(letter, 0) + 1    #@ count
    for i, letter in enumerate(text):
        if count[letter] == 1:                  #@ walk
            return i                            #@ found
    return -1                                   #@ none
`,
        js: `
function firstSingle(text) {
  const count = new Map();                      //@ begin
  for (const letter of text) {
    count.set(letter, (count.get(letter) ?? 0) + 1);    //@ count
  }
  for (let i = 0; i < text.length; i++) {
    if (count.get(text[i]) === 1) {             //@ walk
      return i;                                 //@ found
    }
  }
  return -1;                                    //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int firstSingle(String text) {
    Map<Character, Integer> count = new HashMap<>();    //@ begin
    for (int i = 0; i < text.length(); i++) {
      count.merge(text.charAt(i), 1, Integer::sum);   //@ count
    }
    for (int i = 0; i < text.length(); i++) {
      if (count.get(text.charAt(i)) == 1) {     //@ walk
        return i;                               //@ found
      }
    }
    return -1;                                  //@ none
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

int firstSingle(const string& text) {
  unordered_map<char, int> count;               //@ begin
  for (char letter : text) {
    count[letter]++;                            //@ count
  }
  for (int i = 0; i < (int)text.size(); i++) {
    if (count[text[i]] == 1) {                  //@ walk
      return i;                                 //@ found
    }
  }
  return -1;                                    //@ none
}
`,
      },
    },
    {
      id: 'queue-of-candidates',
      name: 'Keep a queue of candidates',
      time: 'O(n)', space: 'O(k)',
      cost: 'Every letter is counted once. Only its first copy goes into the queue, and it leaves the queue at most once, so the queue never holds more than k places.',
      idea: [
        'Suppose the letters arrive one by one and somebody asks after each of them which letter is the first single one so far. Walking again from the start each time would be slow.',
        'So keep the candidates in a queue, in the order in which they came. When the letter at the front has got a copy, it can never be the answer again, so take it off. Do this until the front is a single letter or the queue is empty.',
      ],
      right: 'The queue holds the first places of the letters in the order of the text. A letter that is taken off has a copy already, and copies do not go away. So the front, once its counter is 1, is the leftmost letter without a copy. Letters further back may have copies as well, but that does not matter before they reach the front.',
      use: 'When the text is still coming in and the answer is wanted at every moment, for example from a keyboard or over a network.',
      views: { text: { type: 'row', label: 'text' }, count: { type: 'map', label: 'count' }, waiting: { type: 'queue', label: 'waiting: candidates, first come first' } },
      *steps({ text }) {
        const count = new Map(), waiting = []
        const shown = () => [...count].map(([x, n]) => [name(x), n]), line = (tone = {}) => ({ cells: waiting.map((i) => name(text[i])), tone })
        yield { at: 'begin', say: 'No letter has come in yet. The queue of candidates is empty.', text: { cells: text }, count: { pairs: [] }, waiting: line() }
        for (let i = 0; i < text.length; i++) {
          const x = text[i], n = (count.get(x) ?? 0) + 1
          const draw = (tone) => ({ text: { cells: text, at: { i }, tone: { kept: range(0, i), now: [i] } }, count: { pairs: shown(), tone: { [n > 1 ? 'bad' : 'now']: [name(x)] } }, waiting: line(tone) })
          count.set(x, n)
          if (n === 1) waiting.push(i)
          const first = text[waiting[0]], fine = waiting.length && count.get(first) === 1
          yield { at: 'arrive', say: n === 1 ? `${name(x)} comes in for the first time and joins the queue. ${waiting.length > 1 ? `In front of it ${name(first)} still waits.` : 'It is alone there and the answer so far.'}` : `${name(x)} comes in again, now ${times(n)}. ${fine ? `The front is ${name(first)}, still single, so nothing changes.` : waiting.length ? `That concerns the front of the queue.` : 'It is not a candidate any more.'}`, vars: { i }, ...draw({ [fine ? 'good' : 'bad']: waiting.length ? [0] : [] }) }
          while (waiting.length && count.get(text[waiting[0]]) > 1) {
            const gone = text[waiting.shift()]
            yield { at: 'drop', say: `${name(gone)} at the front has a copy, so take it off. ${waiting.length ? `Now ${name(text[waiting[0]])} is at the front${count.get(text[waiting[0]]) > 1 ? ', but it has a copy too.' : ' and single.'}` : 'No candidate is left.'}`, vars: { i }, ...draw(waiting.length ? { [count.get(text[waiting[0]]) > 1 ? 'bad' : 'good']: [0] } : {}) }
          }
        }
        const answer = waiting.length ? waiting[0] : -1
        yield { at: 'end', say: answer < 0 ? 'The text is over and the queue is empty. The answer is -1.' : `The text is over. At the front waits ${name(text[answer])}, which came at place ${answer}. That is the answer.`, text: { cells: text, tone: { gone: range(0, text.length), good: answer < 0 ? [] : [answer] } }, count: { pairs: shown() }, waiting: line({ good: answer < 0 ? [] : [0] }) }
        return answer
      },
      code: {
        python: `
from collections import deque

def first_single(text):
    count = {}                                  #@ begin
    waiting = deque()                           #@ begin
    for i, letter in enumerate(text):
        count[letter] = count.get(letter, 0) + 1    #@ arrive
        if count[letter] == 1:                  #@ arrive
            waiting.append(i)                   #@ arrive
        while waiting and count[text[waiting[0]]] > 1:
            waiting.popleft()                   #@ drop
    return waiting[0] if waiting else -1        #@ end
`,
        js: `
function firstSingle(text) {
  const count = new Map();                      //@ begin
  const waiting = [];                           //@ begin
  let front = 0;                                //@ begin
  for (let i = 0; i < text.length; i++) {
    const n = (count.get(text[i]) ?? 0) + 1;
    count.set(text[i], n);                      //@ arrive
    if (n === 1) waiting.push(i);               //@ arrive
    while (front < waiting.length && count.get(text[waiting[front]]) > 1) {
      front++;                                  //@ drop
    }
  }
  return front < waiting.length ? waiting[front] : -1;    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int firstSingle(String text) {
    Map<Character, Integer> count = new HashMap<>();    //@ begin
    Deque<Integer> waiting = new ArrayDeque<>();        //@ begin
    for (int i = 0; i < text.length(); i++) {
      int n = count.merge(text.charAt(i), 1, Integer::sum);    //@ arrive
      if (n == 1) waiting.add(i);                       //@ arrive
      while (!waiting.isEmpty() && count.get(text.charAt(waiting.peek())) > 1) {
        waiting.poll();                                 //@ drop
      }
    }
    return waiting.isEmpty() ? -1 : waiting.peek();     //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <string>
#include <unordered_map>
using namespace std;

int firstSingle(const string& text) {
  unordered_map<char, int> count;               //@ begin
  queue<int> waiting;                           //@ begin
  for (int i = 0; i < (int)text.size(); i++) {
    int n = ++count[text[i]];                   //@ arrive
    if (n == 1) waiting.push(i);                //@ arrive
    while (!waiting.empty() && count[text[waiting.front()]] > 1) {
      waiting.pop();                            //@ drop
    }
  }
  return waiting.empty() ? -1 : waiting.front();    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks for a copy only to the right',
      js: `
function firstSingle(text) {
  for (let i = 0; i < text.length; i++) {
    if (text.indexOf(text[i], i + 1) < 0) return i;
  }
  return -1;
}
`,
    },
    {
      name: 'Goes through the alphabet, not through the text',
      js: `
function firstSingle(text) {
  const count = {};
  for (const letter of text) count[letter] = (count[letter] || 0) + 1;
  for (const letter of Object.keys(count).sort()) if (count[letter] === 1) return text.indexOf(letter);
  return -1;
}
`,
    },
    {
      name: 'Switches a letter on and off at each copy',
      js: `
function firstSingle(text) {
  const single = new Set();
  for (const letter of text) if (!single.delete(letter)) single.add(letter);
  for (let i = 0; i < text.length; i++) if (single.has(text[i])) return i;
  return -1;
}
`,
    },
    {
      name: 'Takes place 0 for “nothing found”',
      js: `
function firstSingle(text) {
  const place = [...text].findIndex((x) => text.indexOf(x) === text.lastIndexOf(x));
  return place > 0 ? place : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only to the right', text: 'The last copy of a letter has no other copy behind it and looks single. In “teeter” that would already stop at the second t. The letters before it count as well.', wrong: 'Looks for a copy only to the right', shows: { text: 'abab' } },
    { title: 'Walking through the map instead of the text', text: 'A map sorted by letter, or a `HashMap` with an order of its own, gives some single letter, but not the first one in the text. Let the second walk go over the text.', wrong: 'Goes through the alphabet, not through the text', shows: { text: 'zebra' } },
    { title: 'Adding and removing in turns', text: 'A set that takes a letter in at the first copy and throws it out at the second takes it in again at the third. Count, or keep a second set of letters that are out for good.', wrong: 'Switches a letter on and off at each copy', shows: { text: 'eeel' } },
    { title: 'Mixing up place 0 and “not found”', text: 'Place 0 is a right answer. Tests such as `if (place)` treat it like nothing, because 0 counts as false in many languages. Compare with -1.', wrong: 'Takes place 0 for “nothing found”', shows: { text: 'Dad' } },
  ],
  questions: [
    { q: 'Can it be done in one walk?', a: 'Yes, with a queue of candidates, or with a map that remembers for each letter its first place and whether a copy came. Then only the letters in the map have to be compared at the end, at most 95 here.' },
    { q: 'Is one walk faster than two?', a: 'Not in a way that matters. Both read each letter a fixed number of times. One walk is worth it when the text cannot be read twice, because it arrives piece by piece.' },
    { q: 'Why is the memory O(k) and not O(1)?', a: 'k is the number of different letters. With a fixed alphabet it has a fixed limit, so O(1) is right as well. O(k) also covers texts with many thousand different signs.' },
    { q: 'What if upper and lower case should count as the same?', a: 'Turn each letter into lower case when you count and when you look up its counter. The place in the text stays the same.' },
    { q: 'How do I find the last single letter instead?', a: 'Count as before and let the second walk run from the right end to the left. The first counter of 1 that it meets is the answer.' },
  ],
  related: ['same-letters-in-another-order', 'longest-stretch-without-repeats', 'does-a-value-occur-twice'],
}
