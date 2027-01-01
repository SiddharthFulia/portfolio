const PAIRS = ['()', '[]', '{}']
const PARTNER = { ')': '(', ']': '[', '}': '{' }
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

// A text in which everything is closed, of n letters (n even).
function inOrder(r, n) {
  const open = []
  let text = ''
  while (text.length < n) {
    if (open.length && (open.length >= n - text.length || r.chance(0.5))) text += open.pop()
    else { const [a, b] = r.pick(PAIRS); text += a; open.push(b) }
  }
  return text
}

export default {
  rank: 11,
  title: 'Are all brackets closed properly',
  known: ['balanced brackets', 'Dyck language'],
  also: ['valid parentheses', 'balanced parentheses', 'matching brackets'],
  level: 'easy',
  tags: ['stack'],
  topics: ['stacks'],
  about: 'Check that every bracket in a text has a partner of its own kind, and that no two pairs cross each other.',

  task: [
    'You get a `text` made of round, square and curly brackets. It is in order when each opening bracket is closed later by one of the same kind, and when a pair that begins inside another one also ends inside it.',
    'Return `true` if the text is in order, otherwise `false`. An empty text is in order, because nothing is left open.',
  ],
  call: {
    name: 'allClosed',
    takes: { text: { type: 'string', label: 'Brackets', least: 0, upTo: 100000, most: 12, letters: '()\\[\\]{}', lettersSay: 'only the brackets ( ) [ ] { }' } },
    gives: 'bool',
  },
  examples: [
    { in: { text: '([{}])[]' }, out: true, why: 'The curly pair lies inside the square one, and that one inside the round one. The last pair stands on its own.' },
    { in: { text: '([)]' }, out: false, why: 'There is one of each, but the round bracket closes while the square one inside it is still open.' },
    { in: { text: '{}((' }, out: false, why: 'The curly pair is fine. The two round brackets are never closed.' },
    { in: { text: '[]}' }, out: false, why: 'The last bracket closes something that was never opened.' },
  ],
  limits: [
    { is: '0 to 100,000 brackets', so: 'All of them can be open at the same time. With 50,000 pairs inside each other, going through the text again for each pair is too slow.' },
    { is: 'Three kinds: ( ), [ ] and { }', so: 'With a single kind a counter would do. With three you have to know which kind is waiting.', met: ({ text }) => new Set(text).size === 6 },
  ],
  hints: [
    'Counting is not enough: “([)]” has one of each. What exactly is wrong with it?',
    'Read from left to right until the first closing bracket. Which of the open ones is the only one it may belong to?',
    'It has to be the one opened last. Keep the open brackets in such a way that the newest is always at hand.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, other: { type: 'row', label: 'not in order' } },
    *steps({ text }) {
      const draw = (say, tone = {}, other = [], bad = [], vars = {}) => ({ say, vars, text: { cells: text, tone }, other: { cells: other, tone: { bad } } })
      yield draw('Eight brackets of three kinds. Does each one have its partner?')
      yield draw('The round bracket at place 0 is closed at place 5. Everything between them has to be closed in there.', { pair: [0, 5] })
      yield draw('It is: the square pair and the curly pair begin and end inside.', { pair: [0, 5], good: [1, 2, 3, 4] })
      yield draw('Pairs may also stand side by side, like the last one.', { good: [6, 7] })
      yield draw('Two pairs that cross are not in order, although each bracket has a partner somewhere.', {}, '([)]', [1, 2])
      yield draw('Nor is a text in which one stays open, or in which one closes that was never opened.', {}, '{}((', [2, 3])
      yield draw('Here all four pairs are fine, so the answer is true.', { good: [0, 1, 2, 3, 4, 5, 6, 7] }, [], [], { answer: true })
    },
  },
  cases: [
    { name: 'Empty text', in: { text: '' } },
    { name: 'One bracket', in: { text: '(' } },
    { name: 'Closing first', in: { text: ')(' } },
    { name: 'The wrong kind closes', in: { text: '(]' } },
    { name: 'One closing bracket too many', in: { text: '(()))' } },
    { name: 'The first one stays open', in: { text: '[()[]' } },
    { name: 'Side by side', in: { text: '()[]{}()' } },
    { name: 'Six inside each other', in: { text: '{[({[()]})]}' } },
    { name: 'The partner waits further down', in: { text: '([))' } },
    { name: 'Two pairs cross deep inside', in: { text: '{(([}]))' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 12)) {
    let text = inOrder(r, n - (n % 2))
    if (n % 2) text += r.pick('()[]{}')
    if (r.chance(0.5)) return { text }
    const i = r.int(0, Math.max(0, n - 1)), j = r.int(0, Math.max(0, n - 1)), list = [...text]
    if (n) r.chance(0.5) ? ([list[i], list[j]] = [list[j], list[i]]) : (list[i] = r.pick('()[]{}'))
    return { text: list.join('') }
  },
  worst(n) {
    const half = n >> 1, open = Array.from({ length: half }, (_, i) => '{[('[i % 3]), close = { '{': '}', '[': ']', '(': ')' }
    return { text: open.join('') + open.reverse().map((c) => close[c]).join('') + (n % 2 ? '(' : '') }
  },

  approaches: [
    {
      id: 'take-pairs-out',
      name: 'Take out pairs that touch',
      time: 'O(n²)', space: 'O(n)',
      cost: 'When the brackets lie deep inside each other, a round only frees the next few. So the number of rounds grows with n, and each of them reads the whole rest.',
      idea: [
        'Somewhere in a text that is in order an opening bracket stands right before its partner. Such a pair is fine and has no influence on the rest, so take it out.',
        'By that other brackets become neighbours. Go on until a whole round finds nothing. If the text is empty then, it was in order.',
      ],
      right: 'Taking out a pair that touches changes nothing: the text is in order afterwards exactly if it was before. And as long as a text in order has letters, there is such a pair, since the innermost bracket has nothing between itself and its partner. So a rest that has none cannot be in order.',
      use: 'For short texts, or to explain what “in order” means. It is a good check for the faster way.',
      views: { text: { type: 'row', label: 'what is left of the text', index: false } },
      *steps({ text }) {
        let round = 0, before
        yield { at: 'begin', say: text ? `${count(text.length, 'bracket')}. Look for an opening bracket right before its partner.` : 'The text is empty, there is nothing to take out.', vars: { round }, text: { cells: text } }
        do {
          before = text.length
          round++
          for (const pair of PAIRS) {
            const found = []
            for (let i = 0; i + 1 < text.length; i++) if (text.slice(i, i + 2) === pair) found.push(i)
            if (!found.length) continue
            yield { at: 'take', say: found.length > 1 ? `Round ${round}: ${pair} touch ${found.length} times. All of these pairs are fine and can go.` : round > 1 ? `Round ${round}: ${pair} touch, now that what stood between them is gone. Take this pair out too.` : `Round 1: here ${pair} touch. Nothing stands between them, so this pair is fine and can go.`, vars: { round }, text: { cells: text, tone: { pair: found.flatMap((i) => [i, i + 1]) } } }
            text = text.replaceAll(pair, '')
          }
          if (text.length < before) yield { at: 'again', say: text ? `“${text}” is left. Brackets that were apart may touch now, so look again.` : 'Nothing is left. One more round would find nothing.', vars: { round }, text: { cells: text } }
        } while (text.length < before)
        yield { at: 'end', say: text ? `No pair touches in “${text}”, yet it is not empty. So the answer is false.` : 'The text is empty: each bracket went together with its partner. The answer is true.', vars: { round, answer: !text }, text: { cells: text, tone: { bad: [...text].map((_, i) => i) } } }
        return !text
      },
      code: {
        python: `
def all_closed(text):
    before = len(text) + 1                       #@ begin
    while len(text) < before:                    #@ again
        before = len(text)
        for pair in ("()", "[]", "{}"):          #@ take
            text = text.replace(pair, "")        #@ take
    return text == ""                            #@ end
`,
        js: `
function allClosed(text) {
  let before = text.length + 1;                  //@ begin
  while (text.length < before) {                 //@ again
    before = text.length;
    for (const pair of ["()", "[]", "{}"]) {     //@ take
      text = text.replaceAll(pair, "");          //@ take
    }
  }
  return text === "";                            //@ end
}
`,
        java: `
class Solution {
  static boolean allClosed(String text) {
    int before = text.length() + 1;              //@ begin
    while (text.length() < before) {             //@ again
      before = text.length();
      for (String pair : new String[]{"()", "[]", "{}"}) {   //@ take
        text = text.replace(pair, "");           //@ take
      }
    }
    return text.isEmpty();                       //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string without(const string& pair, const string& text) {
  string rest;
  for (size_t i = 0; i < text.size(); i++) {
    if (text.compare(i, 2, pair) == 0) i++;      //@ take
    else rest += text[i];                        //@ take
  }
  return rest;
}

bool allClosed(string text) {
  size_t before = text.size() + 1;               //@ begin
  while (text.size() < before) {                 //@ again
    before = text.size();
    for (string pair : {"()", "[]", "{}"}) {     //@ take
      text = without(pair, text);                //@ take
    }
  }
  return text.empty();                           //@ end
}
`,
      },
    },
    {
      id: 'stack-of-open-ones',
      name: 'Keep the open ones on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each bracket is read once, put on the stack at most once and taken off at most once. The stack is as high as the brackets are deep.',
      idea: [
        'Read from left to right. An opening bracket has to wait for its partner, so put it on a stack.',
        'A closing bracket can only belong to the one that was opened last. That one lies on top. If it is of the same kind, take it off, and both are done. If it is another kind, or if nothing is open, the text is not in order.',
        'At the end nothing may be waiting any more.',
      ],
      right: 'The top of the stack is the newest bracket that is still open. A closing bracket that belonged to an older one would end that pair while the newer one, which began inside it, is still open. This is exactly the crossing that is forbidden. So there is only one candidate for each closing bracket, and no choice can be missed.',
      use: 'Always. The same stack checks tags in a page, blocks in a program, or anything else that has to be closed in reverse order.',
      views: { text: { type: 'row', label: 'text' }, waiting: { type: 'stack', label: 'open brackets that wait' } },
      *steps({ text }) {
        const waiting = [], done = []
        const draw = (at, say, i, tone, top) => ({ at, say, vars: { open: waiting.length }, text: { cells: text, at: i < text.length ? { i } : {}, tone: { kept: done, ...tone } }, waiting: { cells: waiting.map(([c]) => c), tone: waiting.length ? { [top]: [waiting.length - 1] } : {} } })
        yield draw('begin', text ? 'Nothing is open yet, the stack is empty.' : 'The text is empty, so nothing will ever be put on the stack.', text.length)
        for (let i = 0; i < text.length; i++) {
          const c = text[i], last = waiting.at(-1)
          if (!PARTNER[c]) {
            waiting.push([c, i])
            yield draw('open', last ? `${c} opens inside ${last[0]}. It has to be closed first, so it goes on top.` : `${c} opens. It goes on the stack and waits for its partner.`, i, { now: [i] }, 'good')
          } else if (last?.[0] === PARTNER[c]) {
            yield draw('close', `${c} closes. The newest open bracket is ${last[0]} from place ${last[1]}, its partner. Take it off, both are done.`, i, { now: [i], pair: [last[1]] }, 'pair')
            waiting.pop()
            done.push(last[1], i)
          } else {
            yield draw('wrong', last ? `${c} closes, but the newest open bracket is ${last[0]}. That one would have to be closed first. The answer is false.` : `${c} closes, but nothing is open. The answer is false.`, i, { bad: last ? [last[1], i] : [i] }, 'bad')
            return false
          }
        }
        yield draw('end', waiting.length ? `The text is read, but ${count(waiting.length, 'bracket')} still ${waiting.length === 1 ? 'waits' : 'wait'} for a partner. The answer is false.` : 'The text is read and nothing waits any more. The answer is true.', text.length, { bad: waiting.map(([, i]) => i) }, 'bad')
        return !waiting.length
      },
      code: {
        python: `
PARTNER = {")": "(", "]": "[", "}": "{"}

def all_closed(text):
    waiting = []                                 #@ begin
    for c in text:
        if c not in PARTNER:                     #@ open
            waiting.append(c)                    #@ open
        elif waiting and waiting[-1] == PARTNER[c]:   #@ close
            waiting.pop()                        #@ close
        else:
            return False                         #@ wrong
    return not waiting                           #@ end
`,
        js: `
const PARTNER = { ")": "(", "]": "[", "}": "{" };

function allClosed(text) {
  const waiting = [];                            //@ begin
  for (const c of text) {
    if (!(c in PARTNER)) {                       //@ open
      waiting.push(c);                           //@ open
    } else if (waiting.at(-1) === PARTNER[c]) {  //@ close
      waiting.pop();                             //@ close
    } else {
      return false;                              //@ wrong
    }
  }
  return waiting.length === 0;                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final Map<Character, Character> PARTNER = Map.of(')', '(', ']', '[', '}', '{');

  static boolean allClosed(String text) {
    Deque<Character> waiting = new ArrayDeque<>();   //@ begin
    for (char c : text.toCharArray()) {
      if (!PARTNER.containsKey(c)) {             //@ open
        waiting.push(c);                         //@ open
      } else if (PARTNER.get(c).equals(waiting.peek())) {   //@ close
        waiting.pop();                           //@ close
      } else {
        return false;                            //@ wrong
      }
    }
    return waiting.isEmpty();                    //@ end
  }
}
`,
        cpp: `
#include <stack>
#include <string>
using namespace std;

char partnerOf(char c) {
  return c == ')' ? '(' : c == ']' ? '[' : c == '}' ? '{' : 0;
}

bool allClosed(const string& text) {
  stack<char> waiting;                           //@ begin
  for (char c : text) {
    char partner = partnerOf(c);
    if (!partner) {                              //@ open
      waiting.push(c);                           //@ open
    } else if (!waiting.empty() && waiting.top() == partner) {   //@ close
      waiting.pop();                             //@ close
    } else {
      return false;                              //@ wrong
    }
  }
  return waiting.empty();                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only compares how many there are of each kind',
      js: `
function allClosed(text) {
  const n = (c) => text.split(c).length;
  return n("(") === n(")") && n("[") === n("]") && n("{") === n("}");
}
`,
    },
    {
      name: 'Counts how deep it is and ignores the kind',
      js: `
function allClosed(text) {
  let deep = 0;
  for (const c of text) {
    deep += "([{".includes(c) ? 1 : -1;
    if (deep < 0) return false;
  }
  return deep === 0;
}
`,
    },
    {
      name: 'Does not look at what is still open at the end',
      js: `
function allClosed(text) {
  const partner = { ")": "(", "]": "[", "}": "{" }, waiting = [];
  for (const c of text) {
    if (!partner[c]) waiting.push(c);
    else if (waiting.pop() !== partner[c]) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Lets a closing bracket pass when nothing is open',
      js: `
function allClosed(text) {
  const partner = { ")": "(", "]": "[", "}": "{" }, waiting = [];
  for (const c of text) {
    if (!partner[c]) waiting.push(c);
    else if (waiting.length && waiting.pop() !== partner[c]) return false;
  }
  return waiting.length === 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting instead of looking at the order', text: 'As many opening as closing brackets of each kind is necessary, but not enough. In “([)]” the numbers are right and the pairs cross.', wrong: 'Only compares how many there are of each kind', shows: { text: '([)]' } },
    { title: 'Using one counter for all kinds', text: 'A counter that goes up and down knows how many are open, not which. It takes the ] for the partner of the ( here.', wrong: 'Counts how deep it is and ignores the kind', shows: { text: '(]' } },
    { title: 'Forgetting to look at the stack at the end', text: 'When the text is read without a mistake, brackets may still be waiting. The answer is `true` only if the stack is empty.', wrong: 'Does not look at what is still open at the end', shows: { text: '(()' } },
    { title: 'Taking from an empty stack', text: 'A closing bracket with nothing open is a mistake in the text. In some languages reading the top then stops the program, in others the bracket slips through. Ask first whether the stack is empty.', wrong: 'Lets a closing bracket pass when nothing is open', shows: { text: '())' } },
  ],
  questions: [
    { q: 'Is a counter enough when there is only one kind of bracket?', a: 'Yes. Add 1 for an opening bracket and take 1 away for a closing one. The text is in order if the counter never falls below 0 and ends at 0. The stack would hold nothing but equal brackets then, and only its height matters.' },
    { q: 'How do I say where the mistake is?', a: 'Put the place on the stack together with the bracket. For a wrong or a surplus closing bracket the place is where you are reading. For brackets that stay open it is the place written down at the top of the stack.' },
    { q: 'What do I do with other letters in the text?', a: 'Skip them. Only brackets change the stack, so “f(a[i])” is checked like “([])”. If quotation marks are allowed, brackets inside them have to be skipped too.' },
    { q: 'Can I stop early?', a: 'Yes, in two cases: when a closing bracket does not fit, and when more brackets are open than letters are left. A text with an odd number of brackets is never in order.' },
    { q: 'How deep are the brackets nested?', a: 'As deep as the stack was at its highest. Write down the largest size it reaches while you read.' },
  ],
}
