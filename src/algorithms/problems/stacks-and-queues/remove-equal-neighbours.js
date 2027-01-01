const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 127,
  title: 'Remove equal neighbours until none are left',
  also: ['remove all adjacent duplicates in string', 'candy crush in one row'],
  level: 'easy',
  sections: ['strings'],
  tags: ['stack', 'simulation'],
  topics: ['stacks'],
  about: 'Two equal letters that touch vanish together, and the row closes up. Say what remains when nothing touches any more.',

  task: [
    'A string of beads is written as a `text`, one small letter for each colour. When two beads of the same colour touch, both vanish. The rest closes up, so that new neighbours may touch and vanish as well.',
    'Return the beads that are left when no two equal ones touch any more. It does not matter which pair vanishes first, the end is always the same. It may be empty.',
  ],
  call: {
    name: 'closeUp',
    takes: { text: { type: 'string', label: 'Beads', least: 0, upTo: 100000, most: 14, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string',
  },
  examples: [
    { in: { text: 'tomorrow' }, out: 'tomw', why: 'The two r vanish. Now two o touch and vanish too. The first o never touches another one.' },
    { in: { text: 'brrr' }, out: 'br', why: 'Beads vanish in pairs. Of three equal ones, one is left.' },
    { in: { text: 'papa' }, out: 'papa', why: 'Each colour is there twice, but equal ones never touch.' },
    { in: { text: 'noon' }, out: '', why: 'The two o vanish, then the two n. Nothing is left.' },
  ],
  limits: [
    { is: '0 to 100,000 beads', so: 'Up to 50,000 pairs can vanish. Closing up the whole row each time means billions of moves.' },
    { is: 'Only the letters a to z', so: 'Upper case does not occur, so equal always means the same letter.', met: ({ text }) => text.length > 0 },
  ],
  hints: [
    'After a pair is gone, which two beads can touch that did not touch before?',
    'Read from left to right and keep what is left so far. A new bead only meets the last one of it.',
    'If the two are equal, both go, and the bead before them is the last one again. Which structure gives you the last one that is still there?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'beads' } },
    *steps({ text }) {
      const draw = (say, cells, tone = {}, vars = {}) => ({ say, vars, text: { cells, tone } })
      yield draw('Eight beads. Equal letters are beads of the same colour.', text)
      yield draw('There are three o, but they do not touch each other. That alone does nothing.', text, { bad: [1, 3, 6] })
      yield draw('The two r touch, so both vanish.', text, { now: [4, 5] })
      yield draw('The row closes up. Now two o are neighbours, and they vanish as well.', 'tomoow', { now: [3, 4] })
      yield draw('No equal ones touch any more. What is left is the answer: tomw.', 'tomw', { good: [0, 1, 2, 3] }, { answer: 'tomw' })
    },
  },
  cases: [
    { name: 'No beads', in: { text: '' } },
    { name: 'One bead', in: { text: 'q' } },
    { name: 'Two equal ones', in: { text: 'aa' } },
    { name: 'Four in a row', in: { text: 'xaaaay' } },
    { name: 'Five in a row', in: { text: 'aaaaa' } },
    { name: 'All vanish from the inside', in: { text: 'abcddcba' } },
    { name: 'Two groups that meet', in: { text: 'cabbaxxc' } },
    { name: 'The first bead vanishes last', in: { text: 'abbacd' } },
    { name: 'Nothing touches', in: { text: 'abcabc' } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 14)) => ({ text: r.word(n, r.pick(['ab', 'abc', 'abcd'])) }),
  worst(n) {
    const half = Array.from({ length: n >> 1 }, (_, i) => 'abc'[i % 3]).join('')
    return { text: half + [...half].reverse().join('') + (n % 2 ? 'z' : '') }
  },

  approaches: [
    {
      id: 'close-up-and-begin-again',
      name: 'Take a pair out and begin again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Up to n / 2 pairs vanish. Before each one the row is searched from the beginning, and afterwards it is built anew.',
      idea: 'Go along the row until two equal beads stand side by side. Take both out, close up the row and begin again at the front. When a walk finds no pair, the row is finished.',
      right: 'This does exactly what the task says, one pair at a time. Why the choice of the pair does not matter: two pairs that share no bead do not disturb each other, and in three equal beads the same row is left whichever two of them go. Each round makes the row shorter, so it comes to an end.',
      use: 'To play it through by hand, or for short rows.',
      views: { text: { type: 'row', label: 'beads' } },
      *steps({ text }) {
        let i = 0, round = 0
        yield { at: 'begin', say: text.length > 1 ? 'Walk along the row and compare each bead with the next one.' : 'With fewer than two beads nothing can touch.', vars: { i }, text: { cells: text } }
        while (i + 1 < text.length) {
          if (text[i] !== text[i + 1]) { i++; continue }
          round++
          yield { at: i ? ['pair', 'next'] : 'pair', say: `${i ? `Nothing equal touches before place ${i}. There` : 'Right at the front'} two ${text[i]} stand side by side. Both vanish.`, vars: { i, round }, text: { cells: text, at: { i }, tone: { kept: range(0, i), bad: [i, i + 1] } } }
          const joint = i > 0 && i + 2 < text.length ? [text[i - 1], text[i + 2]] : null
          text = text.slice(0, i) + text.slice(i + 2)
          yield { at: 'again', say: `${joint ? `The row closes up, and ${joint[0]} meets ${joint[1]}.` : 'The row closes up.'} Begin again at the front.`, vars: { i: 0, round }, text: { cells: text, tone: joint ? { now: [i - 1, i] } : {} } }
          i = 0
        }
        yield { at: 'end', say: text ? `No equal beads touch. “${text}” is left.` : 'Nothing is left, so the answer is an empty text.', vars: { round }, text: { cells: text, tone: { good: range(0, text.length) } } }
        return text
      },
      code: {
        python: `
def close_up(text):
    i = 0                                        #@ begin
    while i + 1 < len(text):
        if text[i] == text[i + 1]:               #@ pair
            text = text[:i] + text[i + 2:]       #@ pair
            i = 0                                #@ again
        else:
            i += 1                               #@ next
    return text                                  #@ end
`,
        js: `
function closeUp(text) {
  let i = 0;                                     //@ begin
  while (i + 1 < text.length) {
    if (text[i] === text[i + 1]) {               //@ pair
      text = text.slice(0, i) + text.slice(i + 2);   //@ pair
      i = 0;                                     //@ again
    } else {
      i++;                                       //@ next
    }
  }
  return text;                                   //@ end
}
`,
        java: `
class Solution {
  static String closeUp(String text) {
    int i = 0;                                   //@ begin
    while (i + 1 < text.length()) {
      if (text.charAt(i) == text.charAt(i + 1)) {   //@ pair
        text = text.substring(0, i) + text.substring(i + 2);   //@ pair
        i = 0;                                   //@ again
      } else {
        i++;                                     //@ next
      }
    }
    return text;                                 //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string closeUp(string text) {
  int i = 0;                                     //@ begin
  while (i + 1 < (int)text.size()) {
    if (text[i] == text[i + 1]) {                //@ pair
      text.erase(i, 2);                          //@ pair
      i = 0;                                     //@ again
    } else {
      i++;                                       //@ next
    }
  }
  return text;                                   //@ end
}
`,
      },
    },
    {
      id: 'stack-of-beads',
      name: 'Put the beads on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each bead is put on the stack at most once and leaves it at most once. There is no second walk.',
      idea: [
        'Build the row anew, bead by bead, and let equal ones vanish at once. What is left so far lies on a stack.',
        'A new bead can only touch the one on top. If both are equal, take the top off and drop the new one. If not, the new bead goes on top.',
        'By taking the top off, the bead below becomes the last one again. So a whole chain of pairs vanishes without any walk back.',
      ],
      right: 'After each bead the stack holds what is left of everything read so far, and no equal ones touch in it. That stays true: a different bead on top makes no new pair, and an equal one vanishes together with the top, which leaves the row from before that top came. Since the order in which pairs vanish does not matter, the end is the answer.',
      use: 'Always. The same thought works for anything that cancels out with its neighbour, such as a step left and a step right.',
      views: { text: { type: 'row', label: 'beads' }, left: { type: 'stack', label: 'left so far' } },
      *steps({ text }) {
        const left = []
        const draw = (at, say, i, top, look = 'now') => ({ at, say, vars: { size: left.length }, text: { cells: text, at: { i }, tone: i === null ? {} : { gone: range(0, i), [look]: [i] } }, left: { cells: left, tone: top && left.length ? { [top]: [left.length - 1] } : {} } })
        yield draw('begin', text ? 'Nothing is read yet, the stack is empty.' : 'There are no beads, so nothing is left.', null)
        for (let i = 0; i < text.length; i++) {
          const c = text[i], top = left.at(-1)
          if (top === c) {
            yield draw('vanish', `${c} meets the ${c} on top. Both vanish${left.length > 1 ? `, and ${left.at(-2)} is on top again` : ', and the stack is empty'}.`, i, 'bad', 'bad')
            left.pop()
          } else {
            left.push(c)
            yield draw('stay', top === undefined ? `${i ? 'The stack is empty' : `${c} is the first bead`}, so ${i ? c : 'it'} meets nothing. Put it on the stack.` : `${c} meets ${top}. They differ, so ${c} goes on top.`, i, 'good')
          }
        }
        yield { ...draw('end', left.length ? `All beads are read. From bottom to top “${left.join('')}” is left.` : 'All beads are read and the stack is empty. The answer is an empty text.', null), left: { cells: left, tone: { good: left.map((_, i) => i) } } }
        return left.join('')
      },
      code: {
        python: `
def close_up(text):
    left = []                                    #@ begin
    for c in text:
        if left and left[-1] == c:               #@ vanish
            left.pop()                           #@ vanish
        else:
            left.append(c)                       #@ stay
    return "".join(left)                         #@ end
`,
        js: `
function closeUp(text) {
  const left = [];                               //@ begin
  for (const c of text) {
    if (left.at(-1) === c) {                     //@ vanish
      left.pop();                                //@ vanish
    } else {
      left.push(c);                              //@ stay
    }
  }
  return left.join("");                          //@ end
}
`,
        java: `
class Solution {
  static String closeUp(String text) {
    StringBuilder left = new StringBuilder();    //@ begin
    for (char c : text.toCharArray()) {
      int last = left.length() - 1;
      if (last >= 0 && left.charAt(last) == c) { //@ vanish
        left.setLength(last);                    //@ vanish
      } else {
        left.append(c);                          //@ stay
      }
    }
    return left.toString();                      //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string closeUp(const string& text) {
  string left;                                   //@ begin
  for (char c : text) {
    if (!left.empty() && left.back() == c) {     //@ vanish
      left.pop_back();                           //@ vanish
    } else {
      left.push_back(c);                         //@ stay
    }
  }
  return left;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes through the row only once',
      js: `
function closeUp(text) {
  return text.replace(/(.)\\1/g, "");
}
`,
    },
    {
      name: 'Keeps one bead of each pair',
      js: `
function closeUp(text) {
  return [...text].filter((c, i) => c !== text[i - 1]).join("");
}
`,
    },
    {
      name: 'Takes out all equal beads that touch, not just two',
      js: `
function closeUp(text) {
  let before;
  do {
    before = text;
    text = text.replace(/(.)\\1+/g, "");
  } while (text !== before);
  return text;
}
`,
    },
    {
      name: 'Only counts how often each letter occurs',
      js: `
function closeUp(text) {
  const odd = new Set();
  for (const c of text) odd.has(c) ? odd.delete(c) : odd.add(c);
  return [...odd].join("");
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after one walk', text: 'When a pair vanishes, the beads left and right of it become neighbours. They may be equal, although nothing equal stood there before.', wrong: 'Goes through the row only once', shows: { text: 'noon' } },
    { title: 'Leaving one bead of a pair', text: 'That is a different task, the one where repeated letters are shortened to one. Here both go.', wrong: 'Keeps one bead of each pair', shows: { text: 'xaay' } },
    { title: 'Taking out a whole group', text: 'Of three equal beads two vanish and one stays. A pair always means two.', wrong: 'Takes out all equal beads that touch, not just two', shows: { text: 'brrr' } },
    { title: 'Looking at the number of beads only', text: 'An even number of one colour does not mean that they vanish. What counts is whether they ever touch.', wrong: 'Only counts how often each letter occurs', shows: { text: 'papa' } },
    { title: 'Comparing with the last letter of the text', text: 'The neighbour of a new bead is the last one that is still there, not `text[i - 1]`. That one may have vanished long ago.' },
  ],
  questions: [
    { q: 'Why is the end always the same, whichever pair goes first?', a: 'Two pairs either share no bead, then both can go in any order. Or they overlap in three equal beads, and then one bead of this colour is left in the same spot, whichever pair you take. So no choice ever leads somewhere else.' },
    { q: 'Can it be done without extra memory?', a: 'Yes, if the text may be changed. Use its front part as the stack: a second pointer marks where the row that is left ends. It never overtakes the reading place, so nothing unread is overwritten.' },
    { q: 'What if three equal beads have to touch before they vanish?', a: 'Put pairs of letter and count on the stack. An equal bead raises the count on top. When it reaches 3, the entry goes.' },
    { q: 'What has this to do with brackets?', a: 'It is the same thought. An opening bracket and its partner vanish when they touch, and a text is in order if nothing is left. Only what counts as a pair is different.' },
  ],
  related: ['are-the-brackets-closed-properly'],
}
