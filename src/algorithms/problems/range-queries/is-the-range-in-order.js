const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const yes = (x) => (x ? 'true' : 'false')
const list = (xs) => (xs.length < 2 ? `${xs[0] ?? ''}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const SHELF = { type: 'row', label: 'number on the back of each book' }
const many = (n) => Math.max(1, Math.floor(n * 0.75))
const near = (r, n) => [r.int(0, n >> 4), r.int(n - 1 - (n >> 4), n - 1)]
// A shelf that is in order, with equal neighbours here and there
const tidy = (r, n) => { let x = r.int(1, 5); return range(0, n).map(() => { const now = x; x += r.int(0, 8); return now }) }

const walk = (look) => `
function stretchesInOrder(shelf, checks) {
  return checks.map(([first, last]) => {
    ${look}
    return true;
  });
}
`
const count = ({ mark = 'shelf[i] < shelf[i - 1]', answer = 'falls[last] === falls[first]' }) => `
function stretchesInOrder(shelf, checks) {
  const falls = [0];
  for (let i = 1; i < shelf.length; i++) falls.push(falls[i - 1] + (${mark} ? 1 : 0));
  return checks.map(([first, last]) => ${answer});
}
`

export default {
  rank: 28009,
  title: 'Is the range in order',
  known: ['sorted subarray queries'],
  also: ['is the subarray non-decreasing', 'range sorted check', 'count of descents in a range'],
  level: 'easy',
  sections: ['arrays', 'sorting'],
  parts: { 'range-queries': 'basics' },
  tags: ['prefix sums', 'counting', 'dynamic programming'],
  topics: ['arrays'],
  about: 'Books on a long shelf carry numbers. For many stretches of the shelf, say whether the numbers in it never fall.',

  task: [
    'In a library every book has a number on its back. `shelf[i]` is the number of the book at place `i`, counted from 0. Several copies of one book have the same number.',
    'Before the library opens, helpers check the shelf. Each check `[first, last]` is about the places `first` to `last`, both included. Such a stretch is in order if no book in it has a smaller number than the book just before it in the same stretch.',
    'Return for each check whether its stretch is in order. Nobody moves a book during the checks.',
  ],
  call: {
    name: 'stretchesInOrder',
    takes: {
      shelf: { type: 'int[]', label: 'Number of each book', min: 1, max: 2000000, least: 1, upTo: 200000, most: 10 },
      checks: { type: 'int[][]', label: 'Checks: first, last', min: 0, max: 199999, least: 1, upTo: 150000, most: 6 },
    },
    gives: 'bool[]',
    valid({ shelf, checks }) {
      if (checks.some((x) => x.length !== 2)) return 'Each check has two numbers: the first place and the last one.'
      if (checks.some(([a, b]) => a > b)) return 'A check ends before it begins.'
      if (checks.some((x) => x[1] >= shelf.length)) return `A check goes beyond the shelf. The last place is ${shelf.length - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { shelf: [14, 20, 20, 31, 17, 25, 40, 38], checks: [[0, 3], [2, 5], [4, 6], [7, 7]] }, out: [true, false, true, true], why: 'Two copies of 20 side by side are fine. From place 3 to 4 the number falls from 31 to 17. The stretch 4 to 6 begins with this 17, and inside it nothing falls. One book alone is always in order.' },
    { in: { shelf: [5, 9, 2, 7], checks: [[0, 3], [0, 1], [1, 2], [2, 3]] }, out: [false, true, false, true], why: 'The ends 5 and 7 look right, but between them stands a 2 behind a 9.' },
  ],
  limits: [
    { is: '1 to 200,000 books and 1 to 150,000 checks', so: 'Passing all books for each check takes up to 30 billion steps.' },
    { is: 'Numbers from 1 to 2,000,000' },
  ],
  hints: [
    'What exactly spoils a stretch? It is always one place where the number is smaller than the one before. Mark these places.',
    'Now a check asks whether there is a mark inside the stretch. How do you count the marks between two places without walking there?',
    'A mark at `first` itself compares this book with the one before the stretch. Does it count?',
  ],
  asks: {
    views: { shelf: SHELF },
    *steps({ shelf }) {
      const draw = (say, tone = {}, vars = {}, span) => ({ say, vars, shelf: { cells: shelf, tone, span: span ? { check: span } : {} } })
      yield draw('Eight books with their numbers.')
      yield draw('Check 0 to 3: 14, 20, 20, 31. Equal neighbours are allowed, so this is in order.', { good: [0, 1, 2, 3] }, { answer: true }, [0, 3])
      yield draw('Check 2 to 5: behind the 31 stands a 17. That is not in order.', { bad: [3, 4] }, { answer: false }, [2, 5])
      yield draw('Check 4 to 6 begins with the 17. The 31 before it does not belong to this stretch, and 17, 25, 40 is in order.', { good: [4, 5, 6], gone: [3] }, { answer: true }, [4, 6])
      yield draw('Check 7 to 7 is a single book. Nothing can be wrong with it.', { good: [7] }, { answer: true }, [7, 7])
    },
  },
  hidden: [
    { name: 'One book', in: { shelf: [2000000], checks: [[0, 0]] }, breaks: 'A way that needs two neighbours. One book alone is in order.' },
    { name: 'The fall is just before the stretch', in: { shelf: [9, 1, 2, 3], checks: [[1, 3], [1, 1], [0, 3]] }, breaks: 'Counting the mark at the first place. It compares 1 with the 9, which stands outside.', catches: ['Looks at the book before the stretch too'] },
    { name: 'The fall is just behind the stretch', in: { shelf: [3, 4, 5, 1], checks: [[0, 2], [2, 2], [0, 3]] }, breaks: 'Comparing the last book with the one behind it.', catches: ['Looks at the book behind the stretch too'] },
    { name: 'The last two books are swapped', in: { shelf: [1, 2, 4, 3], checks: [[0, 3], [2, 3], [0, 2]] }, breaks: 'Stopping one pair too early. The only fall is between the last two.', catches: ['Leaves out the last pair'] },
    { name: 'All copies of one book', in: { shelf: [7, 7, 7, 7, 7], checks: [[0, 4], [1, 2], [3, 3]] }, breaks: 'Asking for numbers that rise. Equal neighbours are in order.', catches: ['Does not allow equal neighbours'] },
    { name: 'Good ends, trouble between them', in: { shelf: [1, 8, 3, 9], checks: [[0, 3], [0, 2], [0, 1]] }, breaks: 'Comparing only the first book with the last.', catches: ['Compares only the two ends', 'Compares every book with the first one'] },
    { name: 'The shelf stands the wrong way round', in: { shelf: [6, 5, 4, 3, 2], checks: [[0, 4], [2, 3], [4, 4], [0, 0]] }, breaks: 'Calling a stretch tidy that falls all the time. Only the single books are in order.' },
    { name: 'Three thousand books, by chance', size: 3000, make: 'random', breaks: 'A mark at the edge that is counted wrongly. Many of these checks begin or end right at a fall.', catches: ['Looks at the book before the stretch too', 'Looks at the book behind the stretch too', 'Leaves out the last pair', 'Does not allow equal neighbours'] },
    { name: 'Largest size, short stretches', size: 200000, make: 'random', breaks: 'Marking anew for each check. A list of the length of the shelf, made 150,000 times, is far too much.' },
    { name: 'Largest size, all in order', size: 200000, make: (r, n) => ({ shelf: tidy(r, n), checks: r.list(many(n), () => near(r, n)) }), breaks: 'Walking until something falls. Nothing ever does, so each of the 150,000 walks goes to the very end.', catches: ['book-by-book'] },
    { name: 'Largest size, one fall near the end', size: 200000, make: (r, n) => { const shelf = tidy(r, n), at = n - 1 - r.int(0, n >> 5); shelf[at] = 1; return { shelf, checks: r.list(many(n), () => near(r, n)) } }, breaks: 'Stopping at the first fall. It saves nothing here, because the fall comes after nearly the whole stretch.', catches: ['book-by-book'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 9), stretch = () => { const a = r.int(0, size - 1); return [a, Math.min(size - 1, a + r.int(0, n ? 12 : 4))] }
    let x = r.int(1, 9)
    const shelf = range(0, size).map(() => { x = r.int(0, 5) ? x + r.int(0, 3) : r.int(1, n ? 2000000 : 9); x = Math.min(x, 2000000); return x })
    return { shelf, checks: r.list(n ? many(n) : r.int(1, 6), stretch) }
  },
  worst: (n) => ({ shelf: range(1, n + 1), checks: range(0, many(n)).map(() => [0, n - 1]) }),

  approaches: [
    {
      id: 'book-by-book',
      name: 'Compare neighbours for each check',
      time: 'O(n · q)', space: 'O(1)',
      growth: false,
      cost: 'For q checks. A tidy stretch is passed from one end to the other, and that can be all n books. Besides the answers nothing is stored.',
      idea: 'Go through the stretch and compare each book with the one before it. At the first smaller number the answer is clear. If none comes, the stretch is in order.',
      right: 'If no number is smaller than the one just before it, then by going on from neighbour to neighbour no number is smaller than any earlier one. So comparing neighbours is enough.',
      use: 'For a few checks, or when most stretches are spoiled near their beginning.',
      views: { shelf: SHELF },
      *steps({ shelf, checks }) {
        const out = []
        for (const [first, last] of checks) {
          const fall = range(first + 1, last + 1).find((i) => shelf[i] < shelf[i - 1]), draw = (at, say, tone, vars = {}) => ({ at, say, vars, shelf: { cells: shelf, tone, span: { check: [first, last] } } })
          out.push(fall === undefined)
          if (first === last) yield draw('good', `Check ${first} to ${last}: one book has no neighbour in this stretch. It is in order.`, { good: [first] }, { answer: true })
          else if (fall === undefined) yield draw(['walk', 'compare', 'good'], `Check ${first} to ${last}: ${range(first, last + 1).map((i) => shelf[i]).join(', ')}. No number falls, so it is in order.`, { good: range(first, last + 1) }, { answer: true })
          else yield draw(['walk', 'compare', 'bad'], `Check ${first} to ${last}: place ${fall} has ${shelf[fall]}, less than the ${shelf[fall - 1]} before it. Not in order, and the walk ends here.`, { bad: [fall - 1, fall], gone: range(fall + 1, last + 1) }, { answer: false })
        }
        yield { at: 'end', say: `All checks are done: ${list(out.map(yes))}.`, vars: {}, shelf: { cells: shelf } }
        return out
      },
      code: {
        python: `
def stretches_in_order(shelf, checks):
    def in_order(first, last):
        for i in range(first + 1, last + 1):        #@ walk
            if shelf[i] < shelf[i - 1]:             #@ compare
                return False                        #@ bad
        return True                                 #@ good

    return [in_order(first, last) for first, last in checks]  #@ end
`,
        js: `
function stretchesInOrder(shelf, checks) {
  const inOrder = ([first, last]) => {
    for (let i = first + 1; i <= last; i++) {       //@ walk
      if (shelf[i] < shelf[i - 1]) return false;    //@ compare bad
    }
    return true;                                    //@ good
  };
  return checks.map(inOrder);                       //@ end
}
`,
        java: `
class Solution {
  static boolean[] stretchesInOrder(int[] shelf, int[][] checks) {
    boolean[] answers = new boolean[checks.length];
    for (int k = 0; k < checks.length; k++) {
      answers[k] = inOrder(shelf, checks[k][0], checks[k][1]);
    }
    return answers;                                 //@ end
  }

  private static boolean inOrder(int[] shelf, int first, int last) {
    for (int i = first + 1; i <= last; i++) {       //@ walk
      if (shelf[i] < shelf[i - 1]) return false;    //@ compare bad
    }
    return true;                                    //@ good
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool inOrder(vector<int>& shelf, int first, int last) {
  for (int i = first + 1; i <= last; i++) {         //@ walk
    if (shelf[i] < shelf[i - 1]) return false;      //@ compare bad
  }
  return true;                                      //@ good
}

vector<bool> stretchesInOrder(vector<int>& shelf, vector<vector<int>>& checks) {
  vector<bool> answers;
  for (auto& check : checks) answers.push_back(inOrder(shelf, check[0], check[1]));
  return answers;                                   //@ end
}
`,
      },
    },
    {
      id: 'count-the-falls',
      name: 'Count the falls once',
      time: 'O(n + q)', space: 'O(n)',
      growth: false,
      cost: 'For q checks. One walk along the shelf, then two entries are compared for each check.',
      idea: [
        'A place is a fall if its number is smaller than the one before. Walk along the shelf once and write down how many falls there have been up to each place.',
        'The falls inside a stretch are those from place `first + 1` to `last`. A fall at `first` belongs to the book before the stretch and does not count. So the stretch is in order exactly if the entry of `last` is the same as the entry of `first`.',
      ],
      right: 'The entry of `first` has already counted a fall at `first` itself. If the entry of `last` is no larger, there is none from `first + 1` to `last`, and these are all pairs of neighbours inside the stretch.',
      use: 'Whenever the question is “does something happen in this range”: mark it, count the marks along the way, compare two entries.',
      views: { shelf: SHELF, falls: { type: 'row', label: 'falls up to this place' } },
      *steps({ shelf, checks }) {
        const falls = [0], out = []
        for (let i = 1; i < shelf.length; i++) falls.push(falls[i - 1] + (shelf[i] < shelf[i - 1] ? 1 : 0))
        const marks = range(1, shelf.length).filter((i) => shelf[i] < shelf[i - 1])
        const draw = (at, say, shelfTone = {}, fallsTone = {}, vars = {}, span) => ({ at, say, vars, shelf: { cells: shelf, tone: shelfTone, span: span ? { check: span } : {} }, falls: { cells: falls, tone: fallsTone } })
        yield draw(['start', 'count'], marks.length ? `The number falls at ${marks.length === 1 ? 'place' : 'places'} ${list(marks)}. From there on the count is one higher.` : 'The number falls nowhere on this shelf. The count stays 0.', { bad: marks }, { bad: marks })
        for (const [first, last] of checks) {
          const good = falls[first] === falls[last], inside = falls[last] - falls[first]
          out.push(good)
          yield draw('answer', `Check ${first} to ${last}: ${first === last ? `the same place twice, ${falls[first]} and ${falls[last]}` : `the count is ${falls[first]} at the beginning and ${falls[last]} at the end`}. ${good ? 'No fall inside, so it is in order.' : `There ${inside === 1 ? 'is one fall' : `are ${inside} falls`} inside, so it is not in order.`}`, good ? { good: range(first, last + 1) } : { bad: marks.filter((i) => i > first && i <= last) }, { now: [first, last] }, { answer: good }, [first, last])
        }
        yield draw('end', `All checks are done: ${list(out.map(yes))}.`)
        return out
      },
      code: {
        python: `
def stretches_in_order(shelf, checks):
    falls = [0]                                     #@ start
    for i in range(1, len(shelf)):
        fall = 1 if shelf[i] < shelf[i - 1] else 0  #@ count
        falls.append(falls[-1] + fall)              #@ count
    return [falls[first] == falls[last] for first, last in checks]  #@ answer end
`,
        js: `
function stretchesInOrder(shelf, checks) {
  const falls = [0];                                //@ start
  for (let i = 1; i < shelf.length; i++) {
    const fall = shelf[i] < shelf[i - 1] ? 1 : 0;   //@ count
    falls.push(falls[i - 1] + fall);                //@ count
  }
  return checks.map(([first, last]) => falls[first] === falls[last]);  //@ answer end
}
`,
        java: `
class Solution {
  static boolean[] stretchesInOrder(int[] shelf, int[][] checks) {
    int[] falls = new int[shelf.length];            //@ start
    for (int i = 1; i < shelf.length; i++) {
      falls[i] = falls[i - 1] + (shelf[i] < shelf[i - 1] ? 1 : 0);  //@ count
    }
    boolean[] answers = new boolean[checks.length];
    for (int k = 0; k < checks.length; k++) {
      answers[k] = falls[checks[k][0]] == falls[checks[k][1]];  //@ answer
    }
    return answers;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<bool> stretchesInOrder(vector<int>& shelf, vector<vector<int>>& checks) {
  vector<int> falls(shelf.size());                  //@ start
  for (size_t i = 1; i < shelf.size(); i++) {
    falls[i] = falls[i - 1] + (shelf[i] < shelf[i - 1]);  //@ count
  }
  vector<bool> answers;
  for (auto& check : checks) answers.push_back(falls[check[0]] == falls[check[1]]);  //@ answer
  return answers;                                   //@ end
}
`,
      },
    },
    {
      id: 'how-far-the-order-goes',
      name: 'Note how far the order goes',
      time: 'O(n + q)', space: 'O(n)',
      growth: false,
      cost: 'For q checks. One walk from the right, then one comparison for each check.',
      idea: [
        'Write down for each place how far one can go to the right before the number falls. The last place reaches itself. Any other place reaches as far as its neighbour on the right, if that one is not smaller, and otherwise only itself.',
        'So walk from right to left. A stretch is in order if its first place reaches `last` or goes beyond it.',
      ],
      right: 'If the neighbour is not smaller, everything that can be reached from it can be reached from here as well, and nothing more. If it is smaller, the way ends at once. So each entry follows from the one on its right.',
      use: 'When you also want to know where the first fall is: it stands right behind the place that is reached.',
      views: { shelf: SHELF, reach: { type: 'row', label: 'last place that can be reached' } },
      *steps({ shelf, checks }) {
        const n = shelf.length, reach = Array(n).fill(n - 1), out = []
        for (let i = n - 2; i >= 0; i--) reach[i] = shelf[i + 1] < shelf[i] ? i : reach[i + 1]
        const ends = [...new Set(reach)]
        const draw = (at, say, shelfTone = {}, reachTone = {}, vars = {}, span) => ({ at, say, vars, shelf: { cells: shelf, tone: shelfTone, span: span ? { check: span } : {} }, reach: { cells: reach, tone: reachTone } })
        yield draw(['start', 'reach'], ends.length === 1 ? `From right to left. Nothing falls, so every place reaches the last one, ${n - 1}.` : `From right to left. The order breaks behind ${ends.length === 2 ? 'place' : 'places'} ${list(ends.slice(0, -1))}, and no place reaches beyond the next break.`, { pair: ends }, { pair: ends })
        for (const [first, last] of checks) {
          const good = reach[first] >= last
          out.push(good)
          yield draw('answer', `Check ${first} to ${last}: place ${first} reaches ${reach[first]}. ${!good ? `That is before ${last}, so the stretch is not in order.` : reach[first] === last ? 'The check ends right there, so the stretch is in order.' : `That is beyond ${last}, so the stretch is in order.`}`, good ? { good: range(first, last + 1) } : { bad: [reach[first], reach[first] + 1] }, { now: [first] }, { answer: good }, [first, last])
        }
        yield draw('end', `All checks are done: ${list(out.map(yes))}.`)
        return out
      },
      code: {
        python: `
def stretches_in_order(shelf, checks):
    n = len(shelf)
    reach = list(range(n))                          #@ start
    for i in range(n - 2, -1, -1):
        if shelf[i + 1] >= shelf[i]:                #@ reach
            reach[i] = reach[i + 1]                 #@ reach
    return [reach[first] >= last for first, last in checks]  #@ answer end
`,
        js: `
function stretchesInOrder(shelf, checks) {
  const reach = shelf.map((_, i) => i);             //@ start
  for (let i = shelf.length - 2; i >= 0; i--) {
    if (shelf[i + 1] >= shelf[i]) reach[i] = reach[i + 1];  //@ reach
  }
  return checks.map(([first, last]) => reach[first] >= last);  //@ answer end
}
`,
        java: `
class Solution {
  static boolean[] stretchesInOrder(int[] shelf, int[][] checks) {
    int n = shelf.length;
    int[] reach = new int[n];
    reach[n - 1] = n - 1;                           //@ start
    for (int i = n - 2; i >= 0; i--) {
      reach[i] = shelf[i + 1] >= shelf[i] ? reach[i + 1] : i;  //@ reach
    }
    boolean[] answers = new boolean[checks.length];
    for (int k = 0; k < checks.length; k++) {
      answers[k] = reach[checks[k][0]] >= checks[k][1];  //@ answer
    }
    return answers;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<bool> stretchesInOrder(vector<int>& shelf, vector<vector<int>>& checks) {
  int n = shelf.size();
  vector<int> reach(n, n - 1);                      //@ start
  for (int i = n - 2; i >= 0; i--) {
    reach[i] = shelf[i + 1] >= shelf[i] ? reach[i + 1] : i;  //@ reach
  }
  vector<bool> answers;
  for (auto& check : checks) answers.push_back(reach[check[0]] >= check[1]);  //@ answer
  return answers;                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Looks at the book before the stretch too', js: count({ answer: 'falls[last] === (first > 0 ? falls[first - 1] : 0)' }) },
    { name: 'Looks at the book behind the stretch too', js: walk('for (let i = first; i <= last; i++) if (shelf[i + 1] < shelf[i]) return false;') },
    { name: 'Leaves out the last pair', js: walk('for (let i = first + 1; i < last; i++) if (shelf[i] < shelf[i - 1]) return false;') },
    { name: 'Does not allow equal neighbours', js: count({ mark: 'shelf[i] <= shelf[i - 1]' }) },
    { name: 'Compares only the two ends', js: walk('if (shelf[last] < shelf[first]) return false;') },
    { name: 'Compares every book with the first one', js: walk('for (let i = first + 1; i <= last; i++) if (shelf[i] < shelf[first]) return false;') },
  ],
  mistakes: [
    { title: 'The mark at the edge', text: 'The fall at place `first` compares with a book outside the stretch. Whoever subtracts the entry before `first`, as for a sum, counts it by mistake.', wrong: 'Looks at the book before the stretch too', shows: { shelf: [8, 3, 6], checks: [[1, 2]] } },
    { title: 'Equal numbers', text: 'Never falling is not the same as always rising. Two copies of the same book may stand side by side.', wrong: 'Does not allow equal neighbours', shows: { shelf: [4, 4, 6], checks: [[0, 2]] } },
    { title: 'Trusting the two ends', text: 'A small number first and a large one last say nothing about what stands between them.', wrong: 'Compares only the two ends', shows: { shelf: [1, 6, 2, 9], checks: [[0, 3]] } },
    { title: 'Comparing with the first book only', text: 'A book can be larger than the first one and still smaller than its neighbour. It is always the neighbour that counts.', wrong: 'Compares every book with the first one', shows: { shelf: [1, 7, 5], checks: [[0, 2]] } },
    { title: 'One pair too few', text: 'A stretch of five books has four pairs of neighbours. The last pair ends at `last`, so the loop has to reach it.', wrong: 'Leaves out the last pair', shows: { shelf: [2, 3, 1], checks: [[0, 2]] } },
  ],
  questions: [
    { q: 'How would you answer “in order from left to right or from right to left”?', a: 'Count the rises in a second list. A stretch falls all the way, or stays level, if its count of rises does not change. One of the two counts has to stand still.' },
    { q: 'What if single books are exchanged between the checks?', a: 'A new number changes at most two marks, the one at its own place and the one behind it. Keep the marks in a Fenwick tree, then a change and a check take O(log n).' },
    { q: 'Which of the two quick ways tells you more?', a: 'The count says how many falls there are, the reach says where the first one is. For a yes or no both are equally good.' },
    { q: 'How long is the longest stretch in order?', a: 'It is the largest value of `reach[i] - i + 1`. That question alone needs no list, one walk with a counter is enough.' },
  ],
  related: ['longest-rising-stretch', 'sum-of-every-second-place-in-a-range', 'a-place-with-another-value', 'sum-of-a-range-many-questions'],
}
