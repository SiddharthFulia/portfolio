const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const widthOf = (forms) => Math.max(4, Math.max(...forms).toString(2).length)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
// So many of the k children that came before
const ofThem = (n, k) => (k === 1 ? 'the child' : n === k ? `all ${k}` : `${n} of the ${k}`)

export default {
  rank: 629,
  title: 'Bit differences over all pairs',
  also: ['total hamming distance', 'sum of bit differences', 'hamming distance of all pairs'],
  level: 'medium',
  tags: ['bit tricks', 'counting', 'combinations'],
  topics: [],
  about: 'Compare every two numbers of a list in base two and add up at how many places they differ.',

  task: [
    'Before the summer camp every child answers a few questions with yes or no: can you swim, do you eat fish, do you snore? The questions are worth 1, 2, 4, 8 and so on, and a form is stored as one number: the sum of all questions with a yes.',
    'Take two children and count the questions that they answered differently. Do this for every pair of children, each pair once, and add everything up. `forms` holds one number for each child. Return the sum.',
  ],
  call: {
    name: 'differentAnswers',
    takes: { forms: { type: 'int[]', label: 'Forms of the children', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 6 } },
    gives: 'long',
  },
  examples: [
    { in: { forms: [12, 6, 4, 14, 5] }, out: 16, why: 'There are ten pairs. 12 and 6 differ at two questions, 14 and 5 at three, and all ten together make 16.' },
    { in: { forms: [9, 9, 9] }, out: 0, why: 'All three have given the same answers, so no pair differs anywhere.' },
    { in: { forms: [0, 15] }, out: 4, why: 'One child said no four times, the other one yes four times. There is only this one pair.' },
  ],
  limits: [
    { is: '1 to 100,000 children', so: 'That makes up to 5 billion pairs. Looking at each pair takes too long, however fast one comparison is.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'These are at most 30 questions. Going through all forms once for each question is fine.' },
    { is: 'The sum can go over 32 bits', so: 'With 100,000 children up to 2.5 billion pairs differ at a single question. Add up in a 64-bit number.', met: ({ forms }) => forms.length === 100000 },
  ],
  hints: [
    'Write the forms in base two, one below the other. Now every question has a column of its own.',
    'Look at a single column. Three children said no and two said yes. How many pairs differ at this question?',
    'The questions have nothing to do with each other. So the sum over all pairs is the sum over all columns, and a column needs only one number to be counted.',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'one row for each child, 1 is a yes' } },
    *steps({ forms }) {
      const draw = (say, tone) => ({ say, bits: { rows: forms.map((x) => bitsOf(x, 4)), top: worthOf(4), left: forms, tone } })
      const at = (rows, cols) => rows.flatMap((r) => cols.map((c) => [r, c]))
      yield draw('Five children have filled in a form with four questions. 12 is 8 + 4, so this child said yes to these two and no to the others.', { now: at([0], [0, 1, 2, 3]) })
      yield draw('Take the first two children, 12 and 6. They differ at the questions worth 8 and 2. That makes 2.', { good: at([0, 1], [0, 2]) })
      yield draw('Both said yes to the question worth 4, and both said no to the last one. Equal answers do not count.', { bad: at([0, 1], [1, 3]) })
      yield draw('14 and 5 differ at three questions. Every pair counts once, wherever the two stand in the list.', { good: at([3, 4], [0, 2, 3]) })
      yield draw('Five children make ten pairs. All their differences together are 16, so return 16.', { good: at(range(0, 5), range(0, 4)) })
    },
  },
  hidden: [
    { name: 'One child has no partner', in: { forms: [11] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two that differ nowhere', in: { forms: [6, 6] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Everybody said no', in: { forms: [0, 0, 0, 0] }, breaks: 'Code that counts the pairs of people instead of the answers in which they differ.' },
    { name: 'One yes for each child', in: { forms: [1, 2, 4, 8] }, breaks: 'Code that compares only neighbours in the list.', catches: ['Compares only neighbours in the list', 'Counts each question with mixed answers once', 'Counts every pair from both sides'] },
    { name: 'Half and half', in: { forms: [7, 0, 7, 0, 7, 0] }, breaks: 'Code that counts each question with mixed answers once.', catches: ['Compares only neighbours in the list', 'Counts each question with mixed answers once', 'Counts every pair from both sides'] },
    { name: 'One against all others', in: { forms: [31, 0, 0, 0, 0] }, breaks: 'Code that counts every pair from both sides.', catches: ['Compares only neighbours in the list', 'Counts each question with mixed answers once', 'Counts every pair from both sides'] },
    { name: 'Only the highest question', in: { forms: [536870912, 0, 536870912] }, breaks: 'Code that counts each question with mixed answers once, or that counts every pair from both sides.', catches: ['Counts each question with mixed answers once', 'Counts every pair from both sides'] },
    { name: 'The largest numbers', in: { forms: [1000000000, 999999999, 0, 1] }, breaks: 'Code that compares only neighbours in the list, or that counts each question with mixed answers once.', catches: ['Compares only neighbours in the list', 'Counts each question with mixed answers once', 'Counts every pair from both sides'] },
    { name: 'Two camps of 25,000', size: 50000, make: (r, n) => ({ forms: range(0, n).map((i) => (i % 2 ? 536870911 : 0)) }), breaks: 'Code that adds up in 32 bits. 625 million pairs differ at 29 questions each.', catches: ['every-pair', 'Adds up in 32 bits'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Compare every pair” runs out of time here.', catches: ['every-pair', 'Compares only neighbours in the list', 'Counts each question with mixed answers once', 'Counts every pair from both sides', 'Adds up in 32 bits'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Compare every pair” runs out of time here.', catches: ['every-pair', 'Compares only neighbours in the list', 'Counts each question with mixed answers once', 'Counts every pair from both sides', 'Adds up in 32 bits'] },
  ],
  random: (r, n) => ({ forms: r.ints(n ?? r.int(1, 6), 0, n ? 1000000000 : 15) }),
  worst: (n) => ({ forms: range(0, n).map((i) => (i * 19993) % 1000000000) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair',
      time: 'O(n² · b)', space: 'O(1)', growth: false,
      cost: 'n · (n − 1) / 2 pairs, and up to b steps for each, where b is the number of questions. For 100,000 children that is more than 100 billion steps.',
      idea: [
        'Take each child in turn and compare it with every child further down the list. `a ^ b`, called XOR, has a 1 at each place where the two numbers differ.',
        'Then count the ones: `differ & (differ - 1)` takes the lowest one away, so there is one round for each difference.',
      ],
      right: 'Each child is compared only with those behind it. So every pair comes up exactly once, and never a second time the other way round. XOR looks at each question by itself, so its ones are just the different answers.',
      use: 'For up to some thousand numbers, or when you want to know the difference of every single pair and not only the sum.',
      views: { bits: { type: 'grid', label: 'one row for each child, 1 is a yes' } },
      *steps({ forms }) {
        const width = widthOf(forms), worth = worthOf(width), rows = forms.map((x) => bitsOf(x, width)), n = forms.length
        const draw = (at, say, total, tone) => ({ at, say, vars: { total }, bits: { rows, top: worth, left: forms, tone } })
        let total = 0
        yield draw('begin', n > 1 ? `Compare every two of the ${n} children, and add up at how many questions they differ.` : 'There is only one child, so there is no pair to compare.', total, {})
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const cols = range(0, width).filter((c) => rows[i][c] !== rows[j][c])
            total += cols.length
            yield draw(cols.length ? ['pair', 'count'] : 'pair', `${forms[i]} and ${forms[j]} ${cols.length ? `differ at ${cols.length > 5 ? count(cols.length, 'question') : `the question${cols.length > 1 ? 's' : ''} worth ${listed(cols.map((c) => worth[c]))}`}. That adds ${cols.length}, and the sum is ${total}.` : `have given the same answers. The sum stays ${total}.`}`, total, { gone: range(0, n).filter((r) => r !== i && r !== j).flatMap((r) => range(0, width).map((c) => [r, c])), good: cols.flatMap((c) => [[i, c], [j, c]]) })
          }
        }
        yield draw('done', `${n > 1 ? 'Every pair was compared. ' : ''}The answer is ${total}.`, total, {})
        return total
      },
      code: {
        python: `
def different_answers(forms):
    total = 0                                 #@ begin
    for i in range(len(forms)):
        for j in range(i + 1, len(forms)):
            differ = forms[i] ^ forms[j]      #@ pair
            while differ:
                differ &= differ - 1          #@ count
                total += 1                    #@ count
    return total                              #@ done
`,
        js: `
function differentAnswers(forms) {
  let total = 0;                              //@ begin
  for (let i = 0; i < forms.length; i++) {
    for (let j = i + 1; j < forms.length; j++) {
      let differ = forms[i] ^ forms[j];       //@ pair
      while (differ > 0) {
        differ &= differ - 1;                 //@ count
        total++;                              //@ count
      }
    }
  }
  return total;                               //@ done
}
`,
        java: `
class Solution {
  static long differentAnswers(int[] forms) {
    long total = 0;                           //@ begin
    for (int i = 0; i < forms.length; i++) {
      for (int j = i + 1; j < forms.length; j++) {
        int differ = forms[i] ^ forms[j];     //@ pair
        while (differ > 0) {
          differ &= differ - 1;               //@ count
          total++;                            //@ count
        }
      }
    }
    return total;                             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long differentAnswers(const vector<int>& forms) {
  long long total = 0;                        //@ begin
  for (size_t i = 0; i < forms.size(); i++) {
    for (size_t j = i + 1; j < forms.size(); j++) {
      int differ = forms[i] ^ forms[j];       //@ pair
      while (differ > 0) {
        differ &= differ - 1;                 //@ count
        total++;                              //@ count
      }
    }
  }
  return total;                               //@ done
}
`,
      },
    },
    {
      id: 'newcomer-against-all',
      name: 'Compare a newcomer with all earlier ones at once',
      time: 'O(n · b)', space: 'O(b)', growth: false,
      cost: 'b is the number of questions, 30 here. Each child needs one step per question, however many children came before it. The memory holds one number for each question.',
      idea: [
        'Let the children arrive one after the other, and note for each question how many have said yes so far.',
        'When a new child comes, you do not have to look at the old forms. If it says no to a question, it differs from all who said yes. If it says yes, it differs from all who said no, and these are all earlier children except those with a yes.',
      ],
      right: 'Of every pair, one child comes later than the other. When it arrives, the pair is counted at each question where the two differ, and never again. For the count it does not matter who said yes earlier, only how many did.',
      use: 'When the numbers come in one by one and you want to know the sum after each of them. The old numbers need not be kept.',
      views: { bits: { type: 'grid', label: 'the newcomer and all who came before it' } },
      *steps({ forms }) {
        const width = widthOf(forms), worth = worthOf(width), n = forms.length, blank = Array(width).fill('')
        const yes = Array(width).fill(0)
        let total = 0
        const draw = (at, say, seen, added, tone) => ({ at, say, vars: { total }, bits: { rows: [...forms.map((x, r) => (r < seen ? bitsOf(x, width) : blank)), [...yes], added], top: worth, left: [...forms, 'yes before', 'adds'], tone } })
        yield draw('begin', 'Nobody has come yet. The row “yes before” will show how many of the earlier children said yes to each question.', 0, blank, {})
        for (const [i, form] of forms.entries()) {
          const bits = bitsOf(form, width), added = bits.map((b, c) => (b ? i - yes[c] : yes[c])), sum = added.reduce((a, b) => a + b, 0), best = added.indexOf(Math.max(...added))
          total += sum
          const tone = { now: range(0, width).map((c) => [i, c]), pair: range(0, i).flatMap((r) => bitsOf(forms[r], width).flatMap((b, c) => (b !== bits[c] ? [[r, c]] : []))), good: added.flatMap((x, c) => (x ? [[n + 1, c]] : [])) }
          const why = `At the question worth ${worth[best]} it says ${bits[best] ? 'yes' : 'no'}, and ${ofThem(added[best], i)} before it said ${bits[best] ? 'no' : 'yes'}.`
          yield draw(form ? ['yes', 'no'] : 'no', !i ? `${form} is the first child. It has nobody to differ from, so only its answers are noted.` : sum ? `${form} comes. ${why} All questions together add ${sum}, and the sum is ${total}.` : `${form} comes and says the same as everybody before. That adds nothing, the sum stays ${total}.`, i + 1, i ? added : blank, tone)
          bits.forEach((b, c) => { yes[c] += b })
        }
        yield { at: 'done', say: `Nobody else comes. The answer is ${total}.`, vars: { total } }
        return total
      },
      code: {
        python: `
def different_answers(forms):
    yes = [0] * 30                            #@ begin
    total = 0
    for seen, form in enumerate(forms):
        for place in range(30):
            if form >> place & 1:
                total += seen - yes[place]    #@ yes
                yes[place] += 1               #@ yes
            else:
                total += yes[place]           #@ no
    return total                              #@ done
`,
        js: `
function differentAnswers(forms) {
  const yes = Array(30).fill(0);              //@ begin
  let total = 0;
  for (let seen = 0; seen < forms.length; seen++) {
    for (let place = 0; place < 30; place++) {
      if ((forms[seen] >> place) & 1) {
        total += seen - yes[place];           //@ yes
        yes[place]++;                         //@ yes
      } else {
        total += yes[place];                  //@ no
      }
    }
  }
  return total;                               //@ done
}
`,
        java: `
class Solution {
  static long differentAnswers(int[] forms) {
    int[] yes = new int[30];                  //@ begin
    long total = 0;
    for (int seen = 0; seen < forms.length; seen++) {
      for (int place = 0; place < 30; place++) {
        if ((forms[seen] >> place & 1) == 1) {
          total += seen - yes[place];         //@ yes
          yes[place]++;                       //@ yes
        } else {
          total += yes[place];                //@ no
        }
      }
    }
    return total;                             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long differentAnswers(const vector<int>& forms) {
  int yes[30] = {};                           //@ begin
  long long total = 0;
  for (int seen = 0; seen < (int)forms.size(); seen++) {
    for (int place = 0; place < 30; place++) {
      if (forms[seen] >> place & 1) {
        total += seen - yes[place];           //@ yes
        yes[place]++;                         //@ yes
      } else {
        total += yes[place];                  //@ no
      }
    }
  }
  return total;                               //@ done
}
`,
      },
    },
    {
      id: 'zeros-times-ones',
      name: 'Look down each column: zeros times ones',
      time: 'O(n · b)', space: 'O(1)', growth: false,
      cost: 'One walk down the list for each of the b questions, 30 here. For 100,000 children that makes 3 million small steps.',
      idea: [
        'Do not look along a pair, look down a column. A column holds the answers of all children to one question.',
        'Two children differ at this question when one of them said no and the other one yes. So every no goes together with every yes: with 3 times no and 2 times yes that makes 3 · 2 = 6 pairs. Count the ones, work out the product, and go on with the next column.',
      ],
      right: 'The sum counts one for each pair and each question at which it differs. It does not matter whether you go through it pair by pair or question by question, every such case is met once. Inside one column, a pair with two equal answers never comes up in the product, and a pair with two different ones comes up once.',
      use: 'As the usual answer. The same change of view helps whenever something is added up over all pairs and the places do not influence each other.',
      views: { bits: { type: 'grid', label: 'one column for each question' } },
      *steps({ forms }) {
        const width = widthOf(forms), worth = worthOf(width), n = forms.length, rows = forms.map((x) => bitsOf(x, width))
        const split = Array(width).fill(''), pairs = Array(width).fill('')
        let total = 0
        const draw = (at, say, tone) => ({ at, say, vars: { total }, bits: { rows: [...rows, [...split], [...pairs]], top: worth, left: [...forms, 'no · yes', 'pairs'], tone } })
        const done = (c) => range(c + 1, width).map((k) => [n + 1, k])
        yield draw('begin', 'Go through the questions one by one, from the right. Each question is a column, and all children stand in it.', {})
        for (let c = width - 1; c >= 0; c--) {
          const ones = rows.filter((row) => row[c]).length, zeros = n - ones
          split[c] = `${zeros}·${ones}`
          pairs[c] = zeros * ones
          total += zeros * ones
          yield draw(['column', 'add'], zeros && ones ? `The question worth ${worth[c]}: ${zeros} said no and ${ones} said yes. Each no with each yes makes ${count(zeros * ones, 'pair')} that differ${zeros * ones === 1 ? 's' : ''}. The sum is ${total}.` : `The question worth ${worth[c]}: ${n > 1 ? `all ${n} children` : 'the only child'} said ${ones ? 'yes' : 'no'}. So no pair differs here, and the sum stays ${total}.`, { pair: range(0, n).filter((r) => !rows[r][c]).map((r) => [r, c]), now: range(0, n).filter((r) => rows[r][c]).map((r) => [r, c]), kept: done(c), good: [[n + 1, c]] })
        }
        yield draw('done', `${width < 30 ? 'Further left everybody has a 0, so nothing is added there. ' : ''}The answer is ${total}.`, { good: range(0, width).map((c) => [n + 1, c]) })
        return total
      },
      code: {
        python: `
def different_answers(forms):
    total = 0                                 #@ begin
    for place in range(30):
        ones = sum(form >> place & 1 for form in forms)   #@ column
        total += (len(forms) - ones) * ones   #@ add
    return total                              #@ done
`,
        js: `
function differentAnswers(forms) {
  let total = 0;                              //@ begin
  for (let place = 0; place < 30; place++) {
    let ones = 0;
    for (const form of forms) {
      ones += (form >> place) & 1;            //@ column
    }
    total += (forms.length - ones) * ones;    //@ add
  }
  return total;                               //@ done
}
`,
        java: `
class Solution {
  static long differentAnswers(int[] forms) {
    long total = 0;                           //@ begin
    for (int place = 0; place < 30; place++) {
      long ones = 0;
      for (int form : forms) {
        ones += form >> place & 1;            //@ column
      }
      total += (forms.length - ones) * ones;  //@ add
    }
    return total;                             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long differentAnswers(const vector<int>& forms) {
  long long total = 0;                        //@ begin
  for (int place = 0; place < 30; place++) {
    long long ones = 0;
    for (int form : forms) {
      ones += form >> place & 1;              //@ column
    }
    total += ((long long)forms.size() - ones) * ones;   //@ add
  }
  return total;                               //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only neighbours in the list',
      js: `
function differentAnswers(forms) {
  let total = 0;
  for (let i = 1; i < forms.length; i++) {
    total += (forms[i] ^ forms[i - 1]).toString(2).split("1").length - 1;
  }
  return total;
}
`,
    },
    {
      name: 'Counts each question with mixed answers once',
      js: `
function differentAnswers(forms) {
  let total = 0;
  for (let place = 0; place < 30; place++) {
    const ones = forms.filter((form) => (form >> place) & 1).length;
    if (ones > 0 && ones < forms.length) total++;
  }
  return total;
}
`,
    },
    {
      name: 'Counts every pair from both sides',
      js: `
function differentAnswers(forms) {
  let total = 0;
  for (let place = 0; place < 30; place++) {
    const ones = forms.filter((form) => (form >> place) & 1).length;
    total += 2 * ones * (forms.length - ones);
  }
  return total;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function differentAnswers(forms) {
  let total = 0;
  for (let place = 0; place < 30; place++) {
    const ones = forms.filter((form) => (form >> place) & 1).length;
    total = (total + ones * (forms.length - ones)) | 0;
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing only children side by side', text: 'A pair is any two of the list, not only two that follow each other. For three children 1, 2 and 4 the first and the last one are a pair as well.', wrong: 'Compares only neighbours in the list', shows: { forms: [1, 2, 4] } },
    { title: 'Counting the columns instead of the pairs', text: 'A column with mixed answers does not count once, it counts for every pair that differs in it. Two zeros and two ones already make four such pairs.', wrong: 'Counts each question with mixed answers once', shows: { forms: [0, 0, 1, 1] } },
    { title: 'Taking every pair twice', text: 'Two loops that both run over the whole list meet each pair in both orders. In the product zeros · ones every pair is there once already, so do not double it.', wrong: 'Counts every pair from both sides', shows: { forms: [0, 1] } },
    { title: 'Letting the sum overflow', text: 'In Java and C++ `int` ends at about 2.1 billion. Half of 100,000 children against the other half are 2.5 billion pairs for one question alone. Make the product and the sum 64 bits wide.' },
  ],
  questions: [
    { q: 'Why may every column be counted by itself?', a: 'Because the number of differences of a pair is itself a sum over the columns: 1 for each place where the two differ. A sum of sums can be added up in any order, so take the columns outside and the pairs inside.' },
    { q: 'How do I get the average difference of two numbers?', a: 'Divide the sum by the number of pairs, n · (n − 1) / 2. For the five forms of the first sample that is 16 / 10, so two children differ at 1.6 questions on average.' },
    { q: 'Does this work for answers with more than two choices?', a: 'Yes. Count how often each choice occurs in the column. A pair agrees when both have the same choice, that is c · (c − 1) / 2 pairs for a choice that occurs c times. All other pairs differ.' },
    { q: 'What changes with negative numbers?', a: 'Go through all 32 places. A negative number has ones in front, and they count like any other place. In Python `>>` does this by itself, as long as you stop after a fixed number of places.' },
    { q: 'How many ones should a column have so that the sum gets largest?', a: 'Half of the children. Zeros · ones is largest when both are equally many: with ten children 5 · 5 is 25, but 9 · 1 is only 9.' },
  ],
  related: ['in-how-many-bits-do-they-differ', 'ones-for-all-numbers-up-to-n', 'one-value-among-triples'],
}
