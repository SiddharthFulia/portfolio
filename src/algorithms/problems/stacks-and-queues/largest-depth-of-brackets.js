const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isBracket = (c) => c === '(' || c === ')'
// How many brackets are open behind each letter
const depths = (formula) => { let open = 0; return [...formula].map((c) => (open += c === '(' ? 1 : c === ')' ? -1 : 0)) }

// A formula of n letters, closed properly. `share` is how often a bracket stands there.
function build(r, n, share) {
  let text = '', open = 0
  for (let left = n; left > 0; left--) {
    const bracket = r.chance(share), up = !open || r.chance(0.5)
    if (left === open || (bracket && !up)) { text += ')'; open-- } else if (bracket && left > open + 1) { text += '('; open++ } else text += r.pick('ab12+-*')
  }
  return text
}

export default {
  rank: 10001,
  title: 'Largest depth of brackets',
  also: ['maximum nesting depth of parentheses', 'deepest bracket level', 'bracket depth'],
  level: 'easy',
  sections: ['strings'],
  parts: { 'stacks-and-queues': 'brackets-and-expressions' },
  tags: ['stack', 'counting'],
  topics: ['stacks'],
  about: 'An editor paints each level of brackets in a colour of its own. Count how many colours a formula needs.',

  task: [
    'An editor shows the brackets of a formula in colours, so that you see at once which ones belong together. The outermost pair gets the first colour, a pair directly inside it the second one, and so on. Pairs on the same level share a colour.',
    'You get the `formula` as a text. Every round bracket in it is closed properly. What the other letters mean does not matter. Return how many colours are needed. Without a bracket that is 0.',
  ],
  call: {
    name: 'coloursNeeded',
    takes: { formula: { type: 'string', label: 'Formula', letters: 'a-z0-9+*/()\\-', lettersSay: 'only small letters, digits, round brackets and + - * /', least: 1, upTo: 200000, most: 12 } },
    gives: 'int',
    valid: ({ formula }) => {
      let open = 0
      for (const c of formula) if (c === '(') open++; else if (c === ')' && !open--) return 'A closing bracket comes too early, nothing is open there.'
      return open ? `At the end ${open === 1 ? 'one bracket is' : `${open} brackets are`} still open.` : undefined
    },
  },
  examples: [
    { in: { formula: '(4)+(7(2))' }, out: 2, why: 'The 2 stands in two pairs of brackets, so they need two colours. The pair around the 4 takes the first colour again.' },
    { in: { formula: '((a+b)*c)/d' }, out: 2, why: 'The outer pair holds a + b, its brackets and the c. The pair around a + b lies one level deeper.' },
    { in: { formula: '7*8+9' }, out: 0, why: 'There is no bracket, so no colour is needed.' },
  ],
  limits: [
    { is: 'A formula of 1 to 200,000 letters', so: 'Brackets can lie up to 100,000 levels deep. Going through the whole text once for each level is too slow then.', met: ({ formula }) => formula.startsWith('('.repeat(100000)) },
  ],
  hints: [
    'Put your finger on a letter somewhere in the formula. How do you find out in how many pairs of brackets it stands?',
    'It is the number of brackets that were opened before it and are not closed yet. What happens to this number at the next bracket?',
    'So one number is enough while you read from left to right. Its largest value is what you need, and not its last one.',
  ],
  asks: {
    views: { formula: { type: 'row', label: 'formula' }, colour: { type: 'row', label: 'colour of each bracket', index: false } },
    *steps({ formula }) {
      const level = depths(formula).map((d, i) => (formula[i] === '(' ? d : formula[i] === ')' ? d + 1 : null)), draw = (say, tone, upTo) => ({ say, formula: { cells: formula, tone }, colour: { cells: level.map((x, i) => (i < upTo ? x : null)), tone } })
      yield draw('Three pairs of brackets. Each bracket has to get a colour, here written as a number.', {}, 0)
      yield draw('The pair around the 4 lies in no other one. It gets colour 1.', { now: [0, 2] }, 3)
      yield draw('The next pair lies beside it and not inside it. So colour 1 can be used again.', { bad: [0, 2], now: [4, 9] }, 5)
      yield draw('The pair around the 2 lies inside another one and needs a second colour.', { pair: [4, 9], good: [6, 8] }, 10)
      yield draw('Three pairs, but only two colours. The answer is 2.', { pair: [0, 2, 4, 9], good: [6, 8] }, 10)
    },
  },
  hidden: [
    { name: 'A single letter', in: { formula: 'x' }, breaks: 'Beginning with a depth of 1. Nothing is nested here, so the answer is 0.', catches: ['Says 1 when there is no bracket'] },
    { name: 'No brackets in a longer formula', in: { formula: '12*4-3' }, breaks: 'The same mistake where there is more to read: signs and digits open nothing.', catches: ['Says 1 when there is no bracket'] },
    { name: 'Side by side', in: { formula: '(1)(2)(3)(4)' }, breaks: 'Counting the pairs. There are four of them, but none lies inside another.', catches: ['Counts all pairs'] },
    { name: 'Something between the brackets', in: { formula: '(1+(2+(3)))' }, breaks: 'Looking only for opening brackets that stand side by side. Here a number and a sign always come between them.', catches: ['Counts only brackets that stand side by side'] },
    { name: 'The second part goes deeper', in: { formula: '(a)*(b(c(d)))' }, breaks: 'Being content with the first place where brackets are closed. The deepest place comes later.', catches: ['Stops at the first closing bracket'] },
    { name: 'The first part goes deeper', in: { formula: '(((a)))-(b)' }, breaks: 'Returning the depth of the last part, or beginning anew at each part and keeping only that.' },
    { name: 'Up, down a little, up again', in: { formula: '(a(b)(c(d)))' }, breaks: 'Setting the count back to 0 at a closing bracket. Only one pair is closed there, the outer one stays open.', catches: ['Begins again at 0 after a closing bracket'] },
    { name: 'Brackets with nothing inside', in: { formula: 'f(g()+h(i()))' }, breaks: 'Code that needs something between two brackets before it counts them.' },
    { name: 'Largest size, as deep as possible', size: 200000, make: (r, n) => ({ formula: '('.repeat(n / 2) + ')'.repeat(n / 2) }), want: ({ formula }) => formula.length / 2, breaks: 'Taking off one level at a time. There are 100,000 levels, and each round goes through what is left.', catches: ['peel-the-innermost'] },
    { name: 'Largest size, all side by side', size: 200000, make: (r, n) => ({ formula: '(1)+'.repeat(n / 4) }), want: () => 1, breaks: 'Counting the opening brackets: 50,000 pairs, but only one level.', catches: ['Counts all pairs'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Every mistake in counting that only shows when the depth goes up and down for a long time.', catches: ['Counts all pairs', 'Stops at the first closing bracket', 'Begins again at 0 after a closing bracket'] },
  ],
  random: (r, n = r.int(1, 12)) => ({ formula: build(r, n, n > 12 ? 0.4 : r.pick([0.4, 0.6, 0.9])) }),
  worst: (n) => ({ formula: '('.repeat(Math.floor(n / 2)) + ')'.repeat(Math.floor(n / 2)) }),

  approaches: [
    {
      id: 'peel-the-innermost',
      name: 'Take the innermost pairs away, round by round',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each round reads what is left and takes away one level. With 100,000 levels the rounds read 10 billion letters in all.',
      idea: [
        'Cross out everything that is no bracket. The innermost pairs are then easy to see: an opening bracket with a closing one directly behind it.',
        'Take all of these away at the same time. Now the pairs around them have nothing inside any more and are the innermost ones of the next round. The number of rounds until nothing is left is the answer.',
      ],
      right: 'A pair can only be taken away when nothing is inside it. So it goes exactly one round after the last pair inside it, and a pair with nothing inside goes in round 1. The pair that goes in round k therefore has k − 1 pairs inside each other within it. The last round belongs to the longest such chain, and that is the largest depth.',
      use: 'To see the levels on paper, or for short texts.',
      views: { left: { type: 'row', label: 'brackets that are left' }, round: { type: 'row', label: 'round in which each one goes', index: false } },
      *steps({ formula }) {
        const n = formula.length, round = Array(n).fill(null), letters = range(0, n).filter((i) => !isBracket(formula[i]))
        let left = range(0, n).filter((i) => isBracket(formula[i])), rounds = 0
        const view = (tone = {}) => ({ left: { cells: [...formula].map((c, i) => (round[i] === null || round[i] === rounds ? (isBracket(c) ? c : null) : null)), tone }, round: { cells: round, tone: tone.now ? { now: tone.now } : {} } })
        yield { at: 'strip', say: letters.length ? 'Only the brackets matter. Everything else is taken out.' : 'There are only brackets, so nothing has to be taken out.', vars: { rounds }, ...view() }
        while (left.length) {
          const pairs = left.flatMap((i, k) => (formula[i] === '(' && formula[left[k + 1]] === ')' ? [i, left[k + 1]] : []))
          rounds++
          for (const i of pairs) round[i] = rounds
          left = left.filter((i) => !pairs.includes(i))
          yield { at: 'peel', say: `Round ${rounds}: ${pairs.length === 2 ? 'one pair has' : `${pairs.length / 2} pairs have`} nothing inside and ${pairs.length === 2 ? 'goes' : 'go'}. ${left.length ? `${left.length === 2 ? 'One pair is' : `${left.length / 2} pairs are`} left.` : 'Nothing is left.'}`, vars: { rounds }, ...view({ now: pairs }) }
        }
        rounds++
        yield { at: 'end', say: rounds > 1 ? `It took ${rounds - 1 === 1 ? 'one round' : `${rounds - 1} rounds`}, so that many levels lie inside each other.` : 'No bracket is there, so no round is needed.', vars: { rounds: rounds - 1 }, ...view() }
        return rounds - 1
      },
      code: {
        python: `
def colours_needed(formula):
    left = "".join(c for c in formula if c in "()")   #@ strip
    rounds = 0
    while left:
        left = left.replace("()", "")                 #@ peel
        rounds += 1                                   #@ peel
    return rounds                                     #@ end
`,
        js: `
function coloursNeeded(formula) {
  let left = formula.replace(/[^()]/g, "");           //@ strip
  let rounds = 0;
  while (left) {
    left = left.replaceAll("()", "");                 //@ peel
    rounds++;                                         //@ peel
  }
  return rounds;                                      //@ end
}
`,
        java: `
class Solution {
  static int coloursNeeded(String formula) {
    String left = formula.replaceAll("[^()]", "");    //@ strip
    int rounds = 0;
    while (!left.isEmpty()) {
      left = left.replace("()", "");                  //@ peel
      rounds++;                                       //@ peel
    }
    return rounds;                                    //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int coloursNeeded(const string& formula) {
  string left;
  for (char c : formula) {
    if (c == '(' || c == ')') left += c;              //@ strip
  }
  int rounds = 0;
  while (!left.empty()) {
    string rest;
    for (size_t i = 0; i < left.size(); i++) {        //@ peel
      if (left.compare(i, 2, "()") == 0) i++;         //@ peel
      else rest += left[i];                           //@ peel
    }
    left = rest;
    rounds++;                                         //@ peel
  }
  return rounds;                                      //@ end
}
`,
      },
    },
    {
      id: 'count-what-is-open',
      name: 'Count how many are open',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each letter is looked at once. Two numbers are kept, however long the formula is.',
      idea: [
        'The level of a bracket is the number of pairs around it, and those are the brackets that are open at this moment. A new bracket makes them one more, a closing one makes them one less.',
        'You could put every opening bracket on a stack and take the top off when one is closed. But all things on this stack look the same, so its height is all there is to know, and for that a counter is enough.',
        'Go through the text, count up and down, and remember the largest count.',
      ],
      right: 'Because all brackets are closed properly, a closing bracket always ends the newest open pair. So after each letter the counter says exactly how many pairs are around this place. The count only grows at an opening bracket, and there it is the level of this very pair. So the largest count is the level of the deepest pair.',
      use: 'Always when there is only one kind of bracket. With several kinds you need the stack again, to know which kind has to be closed next.',
      views: { formula: { type: 'row', label: 'formula' }, depth: { type: 'row', bars: true, label: 'open brackets behind each letter', index: false } },
      *steps({ formula }) {
        const all = depths(formula), show = (i, tone = {}) => ({ formula: { cells: formula, at: i < 0 || i >= formula.length ? {} : { i }, tone: i >= 0 && i < formula.length ? { now: [i] } : {} }, depth: { cells: all.map((d, k) => (k <= i ? d : 0)), tone } })
        let open = 0, deepest = 0
        yield { at: 'begin', say: 'Nothing is open yet. Only the brackets will change the count, other letters are passed over.', vars: { open, deepest }, ...show(-1) }
        for (const [i, c] of [...formula].entries()) {
          if (c === '(') {
            open++
            const more = open > deepest
            if (more) deepest = open
            yield { at: ['opens', ...(more ? ['best'] : [])], say: `A bracket opens, ${open === 1 ? 'one is open now' : `${open} are open now`}. ${more ? 'That is more than ever before, so note it.' : `The largest count stays ${deepest}.`}`, vars: { open, deepest }, ...show(i, { [more ? 'good' : 'now']: [i] }) }
          } else if (c === ')') {
            open--
            yield { at: 'closes', say: `One is closed, ${open === 0 ? 'nothing is open any more' : open === 1 ? 'one stays open' : `${open} stay open`}.`, vars: { open, deepest }, ...show(i, { now: [i] }) }
          }
        }
        yield { at: 'end', say: deepest ? `The highest bar has the height ${deepest}. So ${deepest === 1 ? 'one colour is' : `${deepest} colours are`} enough.` : 'The count never left 0. No colour is needed.', vars: { open, deepest }, ...show(formula.length, { good: all.flatMap((d, k) => (d === deepest && d ? [k] : [])) }) }
        return deepest
      },
      code: {
        python: `
def colours_needed(formula):
    open_now = deepest = 0            #@ begin
    for c in formula:
        if c == "(":
            open_now += 1             #@ opens
            if open_now > deepest:    #@ opens
                deepest = open_now    #@ best
        elif c == ")":
            open_now -= 1             #@ closes
    return deepest                    #@ end
`,
        js: `
function coloursNeeded(formula) {
  let open = 0, deepest = 0;                //@ begin
  for (const c of formula) {
    if (c === "(") {
      open++;                               //@ opens
      if (open > deepest) deepest = open;   //@ opens best
    } else if (c === ")") {
      open--;                               //@ closes
    }
  }
  return deepest;                           //@ end
}
`,
        java: `
class Solution {
  static int coloursNeeded(String formula) {
    int open = 0, deepest = 0;                //@ begin
    for (char c : formula.toCharArray()) {
      if (c == '(') {
        open++;                               //@ opens
        if (open > deepest) deepest = open;   //@ opens best
      } else if (c == ')') {
        open--;                               //@ closes
      }
    }
    return deepest;                           //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int coloursNeeded(const string& formula) {
  int open = 0, deepest = 0;                //@ begin
  for (char c : formula) {
    if (c == '(') {
      open++;                               //@ opens
      if (open > deepest) deepest = open;   //@ opens best
    } else if (c == ')') {
      open--;                               //@ closes
    }
  }
  return deepest;                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts all pairs',
      js: `
function coloursNeeded(formula) {
  return [...formula].filter((c) => c === "(").length;
}
`,
    },
    {
      name: 'Counts only brackets that stand side by side',
      js: `
function coloursNeeded(formula) {
  let run = 0, best = 0;
  for (const c of formula) {
    run = c === "(" ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Stops at the first closing bracket',
      js: `
function coloursNeeded(formula) {
  let open = 0;
  for (const c of formula) {
    if (c === "(") open++;
    if (c === ")") break;
  }
  return open;
}
`,
    },
    {
      name: 'Begins again at 0 after a closing bracket',
      js: `
function coloursNeeded(formula) {
  let open = 0, deepest = 0;
  for (const c of formula) {
    if (c === "(") open++;
    if (c === ")") open = 0;
    deepest = Math.max(deepest, open);
  }
  return deepest;
}
`,
    },
    {
      name: 'Says 1 when there is no bracket',
      js: `
function coloursNeeded(formula) {
  let open = 0, deepest = 1;
  for (const c of formula) {
    if (c === "(") deepest = Math.max(deepest, ++open);
    if (c === ")") open--;
  }
  return deepest;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting pairs instead of levels', text: 'Pairs that stand side by side are on the same level. Only a bracket that opens while others are still open goes deeper. So closing brackets have to be counted as well.', wrong: 'Counts all pairs', shows: { formula: '(1)+(2)' } },
    { title: 'Looking for ((( in the text', text: 'Brackets inside each other need not stand next to each other. There may be numbers, signs and even whole closed pairs in between.', wrong: 'Counts only brackets that stand side by side', shows: { formula: '(1+(2))' } },
    { title: 'Going back to 0 too early', text: 'A closing bracket ends one pair, not all of them. Take 1 off the count. It reaches 0 by itself when the outermost pair is closed.', wrong: 'Begins again at 0 after a closing bracket', shows: { formula: '((a)((b)))' } },
    { title: 'Trusting the first peak', text: 'The place where the first bracket closes is the end of the first climb. A higher one can follow, so go through the whole text.', wrong: 'Stops at the first closing bracket', shows: { formula: '(a)+((b))' } },
  ],
  questions: [
    { q: 'Do I need a stack for this?', a: 'No. A stack would hold nothing but equal brackets, and the only question you would ask it is how high it is. The counter is that height. As soon as there are square or curly brackets too, and they have to match, the things on the stack differ and you need it.' },
    { q: 'How do I find the deepest part of the text itself?', a: 'Note the place whenever the largest count grows. The deepest part begins behind this bracket and goes on to the next closing one, because nothing deeper can open in between.' },
    { q: 'How do I see whether all brackets are closed properly?', a: 'With the same counter. It may never fall below 0, and at the end it has to be 0. If it falls below, a bracket was closed that had not been opened.' },
    { q: 'What does this count have to do with trees?', a: 'Each pair of brackets is a node, and the pairs directly inside it are its children. The largest depth of the brackets is the height of this tree, counted in levels.' },
  ],
  related: ['are-the-brackets-closed-properly', 'fewest-brackets-to-add', 'remove-the-fewest-brackets', 'longest-stretch-of-valid-brackets'],
}
