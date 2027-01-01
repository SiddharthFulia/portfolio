const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const asked = (q) => (q === 1 ? '1 question' : `${q} questions`)
const numbers = (c) => (c === 1 ? '1 number' : `${c} numbers`)
const span = (a, b) => (a === b ? `${a}` : `${a} to ${b}`)
// the order in which q questions find their numbers, as a tree: the first question on top, smaller to the left
const plan = (q) => range(0, q).flatMap((d) => range(0, 2 ** d).map((i) => (2 * i + 1) * 2 ** (q - d - 1)))

export default {
  rank: 8007,
  title: 'How many questions does halving need',
  known: ['binary logarithm', 'decision tree'],
  also: ['worst case of binary search', 'guess the number', 'floor of log2 plus one', 'bit length'],
  level: 'easy',
  sections: ['numbers', 'bits'],
  parts: { 'binary-search': 'on-the-answer' },
  tags: ['binary search', 'maths', 'bit tricks'],
  topics: ['searching'],
  about: 'Somebody thinks of a number from 1 to n and only says larger, smaller or right. How many questions are enough, even with bad luck?',

  task: [
    'Your sister thinks of a whole number from 1 to `n`. You name a number, and she says “larger”, “smaller” or “right”. The game ends when she says “right”.',
    'Return how many numbers you have to name at most if you ask as well as possible, whichever number she has in mind. The last one counts too: even if you know the number by then, you still have to name it.',
  ],
  call: {
    name: 'questionsNeeded',
    takes: { n: { type: 'long', label: 'Largest number', min: 1, max: 9000000000000000, most: 16 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 8 }, out: 4, why: 'Name 4, then 6, then 7. If she still says “larger”, it is the 8, and naming it is the fourth question. No plan manages with three.' },
    { in: { n: 7 }, out: 3, why: 'Name 4 first. Three numbers are left on either side, and two questions are enough for them.' },
    { in: { n: 1 }, out: 1, why: 'There is only one number, but it has to be named.' },
  ],
  limits: [
    { is: 'n from 1 to 9,000,000,000,000,000', so: 'Halving makes even that small: 53 questions are enough. Trying out all numbers is out of the question.' },
    { is: 'n does not fit into 32 bits', so: 'Use 64 bits in Java and C++. In JavaScript the signs `>>` and `|` cut a number down to 32 bits, so divide instead.', met: ({ n }) => n > 2147483647 },
  ],
  hints: [
    'After “larger” or “smaller” you know on which side the number is. In the worst case it is always the side with more numbers. Which question makes this side as small as possible?',
    'The number you have named is settled as well. With 8 numbers that leaves 3 on one side and 4 on the other.',
    'Or turn it around: one question is enough for 1 number. How many numbers can you manage with two questions, and how many with three?',
  ],
  asks: {
    views: { open: { type: 'row', label: 'numbers she may have in mind', index: false } },
    *steps({ n }) {
      const cells = range(1, n + 1)
      yield { say: 'She thinks of a number from 1 to 8 and does not tell which one.', vars: { n }, open: { cells } }
      yield { say: 'You name 3, and she says “larger”. Now 1, 2 and 3 are out.', vars: { n }, open: { cells, tone: { now: [2], gone: [0, 1] } } }
      yield { say: 'With luck the first number is right. But only the worst case counts, so plan for bad luck.', vars: { n }, open: { cells, tone: { bad: range(3, 8) } } }
      yield { say: 'Say only the 8 is left. You know it then, but you have to name it all the same.', vars: { n }, open: { cells, tone: { gone: range(0, 7), now: [7] } } }
      yield { say: 'The best plan needs 4 questions, whichever number it is. So the answer is 4.', vars: { n }, open: { cells, tone: { good: range(0, 8) } } }
    },
  },
  hidden: [
    { name: 'Two numbers', in: { n: 2 }, breaks: 'Taking the logarithm of 2. It is 1, but when the first guess is wrong, a second one is needed.', catches: ['Rounds the logarithm up'] },
    { name: 'Five numbers', in: { n: 5 }, breaks: 'Rounding the logarithm up and adding one for safety. Name 3, and two questions are enough for either side.', catches: ['Rounds up and adds one', 'Names one number after the other'] },
    { name: 'One less than a power of two', in: { n: 1023 }, breaks: 'Adding a question that nobody needs. Every question leaves two sides of equal size here, and ten are enough.', catches: ['Rounds up and adds one'] },
    { name: 'A power of two', in: { n: 1024 }, breaks: 'Believing that 2 to the power of 10 takes 10 questions. One number is left over every time, and that makes 11.', catches: ['Rounds the logarithm up'] },
    { name: 'A thousand numbers', in: { n: 1000 }, breaks: 'Rounding the larger side up. If you name the middle one of 125 numbers, 62 are left on it and not 63.', catches: ['Rounds up and adds one'] },
    { name: 'One more than 31 bits can hold', in: { n: 2147483648 }, breaks: 'Halving with a shift in 32 bits. The number becomes negative there, and the loop does not even begin.', catches: ['Halves in 32 bits', 'Rounds the logarithm up'] },
    { name: 'Three billion and more', in: { n: 3333333333 }, breaks: 'Halving with a shift in 32 bits, where more than two billion do not fit.', catches: ['Halves in 32 bits', 'Rounds up and adds one'] },
    { name: 'A large number, one short of a border', in: { n: 562949953421311 }, breaks: 'Trusting a logarithm. This is 2 to the power of 49, minus one, and with decimals the result comes out as 49 exactly.', catches: ['Trusts the decimals of the logarithm', 'Halves in 32 bits'] },
    { name: 'A larger one, one short of a border', in: { n: 4503599627370495 }, breaks: 'Trusting a logarithm again. The difference to the next power of two is too small for a number with decimals.', catches: ['Trusts the decimals of the logarithm', 'Halves in 32 bits'] },
    { name: 'And once more, one short', in: { n: 1125899906842623 }, breaks: 'Rounding in the last digit of a logarithm. Fifty questions are enough, and it says 51.', catches: ['Trusts the decimals of the logarithm', 'Halves in 32 bits'] },
    { name: 'The largest power of two', in: { n: 4503599627370496 }, breaks: 'Stopping when one number is left. It has to be named too, and that is question 53.', catches: ['Rounds the logarithm up'] },
    { name: 'The largest number of all', in: { n: 9000000000000000 }, breaks: 'Naming one number after the other. That would take nine quadrillion questions and not 53.', catches: ['Names one number after the other', 'Halves in 32 bits'] },
  ],
  random: (r, n = r.int(1, 16)) => ({ n }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'play-with-bad-luck',
      name: 'Play the game with bad luck',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Every question at least halves the numbers that are left. Nine quadrillion become one after 52 halvings.',
      idea: [
        'Name the number in the middle. Then it is settled, and the rest lies on two sides that are as equal as possible. With bad luck the number is on the side with more of them.',
        'Of 8 numbers, 7 are left after the question: 3 on one side, 4 on the other. Of 7 numbers it is 3 and 3. So the larger side always has half as many, rounded down.',
        'Play on with that side and count the questions until nothing is left.',
      ],
      right: 'Whatever you name, one side keeps at least half of the numbers, rounded down, and she may always have one from there in mind. So no question does better than the middle one. And fewer numbers never need more questions, so bad luck really is the larger side each time.',
      use: 'When you want to know how long a search by halving takes. It works for any n, also for one that is no power of two.',
      views: { open: { type: 'row', label: 'numbers she may have in mind', index: false } },
      *steps({ n }) {
        const cells = range(1, n + 1)
        let left = n, questions = 0, lo = 1
        yield { at: 'begin', say: `${n === 1 ? 'Only 1 number is' : `All ${n} numbers are`} possible, and nothing was asked yet.`, vars: { left, questions }, open: { cells, tone: {} } }
        while (left > 0) {
          const hi = lo + left - 1, name = lo + Math.ceil(left / 2) - 1, below = name - lo, above = hi - name
          left = Math.floor(left / 2)
          questions++
          yield { at: 'ask', say: below + above ? `Question ${questions}: name ${name}. ${below ? `${numbers(below)} ${below === 1 ? 'lies' : 'lie'} below it and ${above} above` : `${numbers(above)} ${above === 1 ? 'is' : 'are'} left above it`}. With bad luck it is ${above === 1 ? 'the one above' : 'above'}.` : `Question ${questions}: only ${name} is left. Name it, and she says “right”.`, vars: { left, questions }, open: { cells, tone: { gone: [...range(0, lo - 1), ...range(hi, n)], [below + above ? 'now' : 'good']: [name - 1], kept: range(lo - 1, name - 1), bad: range(name, hi) } } }
          lo = name + 1
        }
        yield { at: 'done', say: `Nothing is left to ask about. ${asked(questions)} ${questions === 1 ? 'is' : 'are'} enough, even with bad luck every time.`, vars: { left, questions }, open: { cells, tone: {} } }
        return questions
      },
      code: {
        python: `
def questions_needed(n):
    left, questions = n, 0        #@ begin
    while left > 0:
        left //= 2                #@ ask
        questions += 1            #@ ask
    return questions              #@ done
`,
        js: `
function questionsNeeded(n) {
  let left = n, questions = 0;    //@ begin
  while (left > 0) {
    left = Math.floor(left / 2);  //@ ask
    questions++;                  //@ ask
  }
  return questions;               //@ done
}
`,
        java: `
class Solution {
  static int questionsNeeded(long n) {
    long left = n;                //@ begin
    int questions = 0;            //@ begin
    while (left > 0) {
      left /= 2;                  //@ ask
      questions++;                //@ ask
    }
    return questions;             //@ done
  }
}
`,
        cpp: `
int questionsNeeded(long long n) {
  long long left = n;             //@ begin
  int questions = 0;              //@ begin
  while (left > 0) {
    left /= 2;                    //@ ask
    questions++;                  //@ ask
  }
  return questions;               //@ done
}
`,
      },
    },
    {
      id: 'how-far-do-they-reach',
      name: 'See how far one more question reaches',
      time: 'O(log n)', space: 'O(1)',
      cost: 'The reach more than doubles with every question, so 53 rounds get past nine quadrillion.',
      idea: [
        'Turn the question around: for how many numbers are `q` questions enough? No question is enough for no number, and one is enough for a single number.',
        'With one question more, name a number first. On each side there may be as many numbers as the other questions can manage. So the reach doubles, and the number you named comes on top: 0, 1, 3, 7, 15.',
        'Go on until the reach is at least `n`, and count the questions.',
      ],
      right: 'After “smaller” or “larger” the same number of questions is left for either side, so neither may have more numbers than those can manage. Both sides filled up completely plus the named number is thus the most that is possible, and naming the one in the middle gets there. The first reach that is not below n gives the smallest number of questions.',
      use: 'When you know how many steps you have and want to know how much can be searched with them. Questions about falling eggs and test strips are turned around in the same way.',
      views: { tree: { type: 'tree', label: 'which number is asked when, from the top' } },
      *steps({ n }) {
        let reach = 0, questions = 0
        yield { at: 'begin', say: 'Without any question not one number can be found.', vars: { n, reach, questions }, tree: { cells: [] } }
        while (reach < n) {
          const before = reach
          reach = 2 * reach + 1
          questions++
          const cells = plan(questions), middle = before + 1, over = cells.flatMap((v, i) => (v > n ? [i] : []))
          const text = before ? `${asked(questions)}: name ${middle} first. ${before === 1 ? '1 and 3 need' : `${span(1, before)} and ${span(middle + 1, reach)} each need`} ${before === 1 ? 'one more' : `${questions - 1} more`}. That makes ${before} + 1 + ${before} = ${reach}.` : 'One question is enough for a single number. Name it, and that is it.'
          yield { at: 'more', say: `${text}${reach < n ? '' : ` ${n === reach ? `Just enough for ${n}.` : `More than ${n}.`}`}`, vars: { n, reach, questions }, tree: { cells, tone: { now: [0], kept: range(1, cells.length).filter((i) => !over.includes(i)), gone: over.filter((i) => i) } } }
        }
        const cells = plan(questions), deep = cells.flatMap((v, i) => (v <= n && i >= 2 ** (questions - 1) - 1 ? [i] : []))
        yield { at: 'done', say: `${asked(questions)} ${questions === 1 ? 'reaches' : 'reach'} up to ${reach}${questions > 1 ? `, ${questions - 1} only up to ${(reach - 1) / 2}` : ''}. So ${n} ${n === 1 ? 'number needs' : 'numbers need'} ${questions}.`, vars: { n, reach, questions }, tree: { cells, tone: { gone: cells.flatMap((v, i) => (v > n ? [i] : [])), good: deep } } }
        return questions
      },
      code: {
        python: `
def questions_needed(n):
    reach = questions = 0         #@ begin
    while reach < n:
        reach = 2 * reach + 1     #@ more
        questions += 1            #@ more
    return questions              #@ done
`,
        js: `
function questionsNeeded(n) {
  let reach = 0, questions = 0;   //@ begin
  while (reach < n) {
    reach = 2 * reach + 1;        //@ more
    questions++;                  //@ more
  }
  return questions;               //@ done
}
`,
        java: `
class Solution {
  static int questionsNeeded(long n) {
    long reach = 0;               //@ begin
    int questions = 0;            //@ begin
    while (reach < n) {
      reach = 2 * reach + 1;      //@ more
      questions++;                //@ more
    }
    return questions;             //@ done
  }
}
`,
        cpp: `
int questionsNeeded(long long n) {
  long long reach = 0;            //@ begin
  int questions = 0;              //@ begin
  while (reach < n) {
    reach = 2 * reach + 1;        //@ more
    questions++;                  //@ more
  }
  return questions;               //@ done
}
`,
      },
    },
    {
      id: 'binary-digits',
      name: 'Count the binary digits of n',
      time: 'O(1)', space: 'O(1)',
      cost: 'The computer stores a number in binary anyway. Where its first digit stands can be read off in one step, and JavaScript writes 53 digits at most.',
      idea: [
        'Write `n` in binary. Halving and rounding down does nothing else than strike out the last digit: 1000 is 8, 100 is 4, 10 is 2.',
        'The game with bad luck halves until nothing is left. So it takes just as many questions as `n` has binary digits.',
      ],
      right: 'A question leaves half of the numbers, rounded down, on the larger side, and in binary that is the number without its last digit. After as many questions as there are digits all of them are gone, and one question earlier the leading 1 is still there. So the two counts are always equal.',
      use: 'When you need this count very often or in one line. It also explains why powers of two are the special case: there a new digit begins.',
      views: { digits: { type: 'row', label: 'numbers left, in binary', index: false } },
      *steps({ n }) {
        const text = n.toString(2), cells = [...text].map(Number)
        yield { at: [], say: `In binary ${n} is ${text}.`, vars: { n }, digits: { cells } }
        for (const i of range(1, text.length + 1)) {
          const rest = Math.floor(n / 2 ** i), last = cells.length - i
          yield { at: [], say: rest ? `Question ${i} leaves ${rest}, half of ${Math.floor(n / 2 ** (i - 1))}${Math.floor(n / 2 ** (i - 1)) % 2 ? ' rounded down' : ''}. In binary that is ${rest.toString(2)}: the last digit is gone.` : `Question ${i} settles the last number. No digit is left.`, vars: { n }, digits: { cells, tone: { now: [last], gone: range(last + 1, cells.length) } } }
        }
        yield { at: 'count', say: `One digit for each question. ${n} has ${text.length === 1 ? '1 digit' : `${text.length} digits`}, so the answer is ${text.length}.`, vars: { n }, digits: { cells, tone: { good: range(0, cells.length) } } }
        return text.length
      },
      code: {
        python: `
def questions_needed(n):
    return n.bit_length()                     #@ count
`,
        js: `
function questionsNeeded(n) {
  return n.toString(2).length;                //@ count
}
`,
        java: `
class Solution {
  static int questionsNeeded(long n) {
    return 64 - Long.numberOfLeadingZeros(n);   //@ count
  }
}
`,
        cpp: `
int questionsNeeded(long long n) {
  return 64 - __builtin_clzll(n);             //@ count
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Rounds the logarithm up',
      js: `
function questionsNeeded(n) {
  let left = n, questions = 0;
  while (left > 1) { left = Math.ceil(left / 2); questions++; }
  return questions;
}
`,
    },
    {
      name: 'Rounds up and adds one',
      js: `
function questionsNeeded(n) {
  let left = n, questions = 1;
  while (left > 1) { left = Math.ceil(left / 2); questions++; }
  return questions;
}
`,
    },
    {
      name: 'Names one number after the other',
      js: `
function questionsNeeded(n) {
  return n;
}
`,
    },
    {
      name: 'Halves in 32 bits',
      js: `
function questionsNeeded(n) {
  let left = n | 0, questions = 0;
  while (left > 0) { left >>= 1; questions++; }
  return questions;
}
`,
    },
    {
      name: 'Trusts the decimals of the logarithm',
      js: `
function questionsNeeded(n) {
  return Math.floor(Math.log2(n)) + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the logarithm and rounding it up', text: 'The logarithm of 16 to the base 2 is 4, and after 4 questions one number may be left. You know it then, but the game goes on until you have named it. For most n rounding up hides this, for powers of two it does not.', wrong: 'Rounds the logarithm up', shows: { n: 16 } },
    { title: 'Adding one to be on the safe side', text: 'Rounding up and adding one gives the right answer for powers of two and one too many for all others. Round down and then add one.', wrong: 'Rounds up and adds one', shows: { n: 6 } },
    { title: 'Halving with a shift in JavaScript', text: '`>>` looks at 32 bits only. Three billion become a negative number, and the loop ends before it has begun. `Math.floor(left / 2)` works for all whole numbers up to nine quadrillion.' },
    { title: 'Trusting the decimals', text: 'Just below a power of two the logarithm is so close to a whole number that the computer rounds it to that number. Then a question too many is counted. Halving whole numbers makes no such error.' },
  ],
  questions: [
    { q: 'How many looks does a binary search in a list need?', a: 'The same number. A list with a million values needs 20, since 2 to the power of 20 is a little more than a million. Each look at a place is one question.' },
    { q: 'Is there a cleverer plan than halving?', a: 'Not for the worst case. Each answer that is not “right” leads to one of two sides, so after q questions at most 2 to the power of q, minus one, different numbers can have been named. More numbers than that cannot all be found.' },
    { q: 'And on average?', a: 'It is a little less, because some numbers are named on the way. For n = 7 one number takes one question, two take two and four take three. That is 17 questions for 7 numbers, about 2.4 each.' },
    { q: 'What if she only answers yes or no?', a: 'Then a question such as “is it larger than 4?” settles no number by itself, but you need not name it in the end either. For n numbers the logarithm rounded up is right then: 3 questions for 8 numbers.' },
  ],
  related: ['find-a-number-in-a-sorted-list', 'cost-of-guessing-in-the-worst-case', 'from-which-floor-does-it-break', 'full-rows-from-n-pins'],
}
