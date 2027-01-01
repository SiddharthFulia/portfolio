const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const cards = (n) => `${n} ${n === 1 ? 'card' : 'cards'}`
// Small numbers for the picture that look rolled. No two different selections of them have the same sum.
const ROLLED = [43, 234, 86, 124, 175, 112, 172, 399, 1073, 1693, 1957, 3957]
// A list with what is known about each of its beginnings, from 0 cards up to all of them.
const listOf = (list, rows, tone = {}) => ({
  rows: [['', ...list], ...Object.values(rows).map((row) => range(0, list.length + 1).map((i) => row[i] ?? ''))],
  top: range(0, list.length + 1), left: ['card', ...Object.keys(rows)], tone,
})

export default {
  rank: 2008,
  title: 'Do two beginnings hold the same values',
  also: ['equal sets in two prefixes', 'compare two prefixes as sets', 'same set of values in two prefixes', 'random hash of a set'],
  level: 'medium',
  sections: ['range-queries'],
  parts: { hashing: 'random-fingerprints' },
  tags: ['hash set', 'randomness', 'prefix sums', 'hash map'],
  topics: ['hash-tables', 'arrays'],
  about: 'Two lists, many questions: are the same values in the first a of one and the first b of the other, no matter how often and in which order?',

  task: [
    'You and a friend collect picture cards. `mine` and `yours` list the numbers of the cards in the order in which each of you got them. The same card can come more than once.',
    'Each of the `questions` is a pair `[a, b]`. Say whether the first `a` cards of `mine` and the first `b` cards of `yours` show exactly the same pictures. How often a picture is there does not matter, and neither does the order. With 0 cards there is no picture.',
    'Return a list with true or false for each question.',
  ],
  call: {
    name: 'samePictures',
    takes: {
      mine: { type: 'int[]', label: 'My cards', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 6 },
      yours: { type: 'int[]', label: 'Your cards', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 6 },
      questions: { type: 'int[][]', label: 'Questions', min: 0, max: 100000, least: 1, upTo: 100000, most: 5 },
    },
    gives: 'bool[]',
    valid: ({ mine, yours, questions }) => (questions.some((q) => q.length !== 2) ? 'Each question needs two numbers.' : questions.some(([a, b]) => a > mine.length || b > yours.length) ? 'A question asks for more cards than there are.' : undefined),
  },
  examples: [
    { in: { mine: [5, 3, 5, 8], yours: [3, 5, 5, 3, 8], questions: [[3, 2], [3, 5], [4, 5]] }, out: [true, false, true], why: 'My first 3 cards show 5 and 3, and so do your first 2. With 5 cards you have the 8 as well, and I get it only with my 4th card.' },
    { in: { mine: [1, 4], yours: [3, 2], questions: [[2, 2], [0, 0], [1, 0]] }, out: [false, true, false], why: '1 and 4 are not 3 and 2, although both pairs add up to 5. Two empty beginnings are the same.' },
  ],
  limits: [
    { is: '1 to 100,000 cards in each list', so: 'Collecting both beginnings anew for each question takes up to 200,000 steps, and that 100,000 times.' },
    { is: '1 to 100,000 questions, each with two numbers from 0 on', so: 'Each question has to be answered in a few steps from what was written down before.', met: ({ questions }) => questions.length === 100000 && questions.some((q) => q.includes(0)) },
    { is: 'Card numbers from 1 to 1,000,000,000', so: 'A list with one place for each possible card would be far too long.' },
  ],
  hints: [
    'You cannot compare whole sets for every question. What one number could you write down for each beginning, so that equal sets have equal numbers?',
    'The sum of the cards, each picture added only when it is new, is equal for equal sets. But 1 and 4 have the same sum as 2 and 3. What could you add in place of the card number?',
    'Give every picture a large random number of its own, the same one in both lists. Then different sets have different sums, except in a case so rare that you will never see it.',
  ],
  asks: {
    views: { mine: { type: 'row', label: 'mine' }, yours: { type: 'row', label: 'yours' } },
    *steps({ mine, yours }) {
      const draw = (say, a, b, tone) => ({ say, mine: { cells: mine, span: a ? { first: [0, a - 1] } : {}, tone: tone && a ? { [tone]: range(0, a) } : {} }, yours: { cells: yours, span: b ? { first: [0, b - 1] } : {}, tone: tone && b ? { [tone]: range(0, b) } : {} } })
      yield draw('Two lists of cards, in the order in which they came.', 0, 0)
      yield draw('My first 3 against your first 2: I have 5 and 3, you have 3 and 5. The same pictures: true.', 3, 2, 'good')
      yield draw('That I have the 5 twice does not count, and the order does not count either.', 3, 2, 'good')
      yield draw('My first 3 against your first 5: you have the 8, and I do not. That is false.', 3, 5, 'bad')
      yield draw('My first 4 against your first 5: both show 3, 5 and 8. True again.', 4, 5, 'good')
    },
  },
  hidden: [
    { name: 'Nothing at all', in: { mine: [7], yours: [9], questions: [[0, 0], [1, 0], [0, 1], [1, 1]] }, breaks: 'Comparing only how many pictures there are. 7 and 9 are one picture each, but not the same one.', catches: ['Compares only how many pictures there are'] },
    { name: 'The same card again and again', in: { mine: [4, 4, 4], yours: [4], questions: [[3, 1], [2, 1], [0, 1]] }, breaks: 'Adding a card each time it comes. Three times the 4 is still one picture.', catches: ['Adds a card each time it comes'] },
    { name: 'The other way round', in: { mine: [10, 20, 30], yours: [30, 20, 10], questions: [[3, 3], [2, 2], [1, 3]] }, breaks: 'Comparing place by place. All three pictures are there in both lists, only backwards.', catches: ['Compares place by place'] },
    { name: 'Pairs with equal sums', in: { mine: [1, 6, 4], yours: [3, 4, 2], questions: [[2, 2], [3, 3], [1, 1]] }, breaks: 'Adding the card numbers themselves. 1 and 6 make 7, and so do 3 and 4.', catches: ['Adds the card numbers themselves'] },
    { name: 'Sums and squares agree', in: { mine: [1, 5, 6], yours: [2, 3, 7], questions: [[3, 3]] }, breaks: 'Comparing number, sum and sum of squares. Both sides have 3 pictures, the sum 12 and the squares 62.', catches: ['Compares number, sum and squares', 'Adds the card numbers themselves'] },
    { name: 'One picture more', in: { mine: [3, 3], yours: [3, 8], questions: [[1, 2], [2, 2], [2, 1]] }, breaks: 'Asking only whether my pictures are among yours. The 8 is missing on my side.', catches: ['Asks only whether mine are among yours'] },
    { name: 'The largest card numbers', in: { mine: [1000000000, 1, 999999999], yours: [1, 1000000000, 1000000000], questions: [[2, 3], [3, 3], [1, 1], [2, 2]] }, breaks: 'A list with one place for each possible card. It would need a billion places.', catches: ['Adds a card each time it comes', 'Compares place by place'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Collecting the pictures of both beginnings for each question: about 10 billion cards to look at.', catches: ['both-sets', 'Adds a card each time it comes', 'Compares only how many pictures there are'] },
    { name: 'Largest size, pairs the other way round', size: 100000, make: (r, n) => { const mine = r.shuffle(range(1, n + 1)); return { mine, yours: mine.map((_, i) => mine[i ^ 1] ?? mine[i]), questions: r.list(n, () => { const a = r.int(0, n); return [a, r.chance(0.8) ? a : r.int(0, n)] }) } }, want: ({ mine, questions }) => questions.map(([a, b]) => a === b && (a % 2 === 0 || a === mine.length)), breaks: 'Comparing counts. Every second time just one picture is another one, among up to 100,000 that agree.', catches: ['both-sets', 'Compares place by place', 'Compares only how many pictures there are'] },
    { name: 'Largest size, one picture only', size: 100000, make: (r, n) => ({ mine: Array(n).fill(1000000000), yours: Array(n).fill(1000000000), questions: r.list(n, () => [r.int(0, n), r.int(0, n)]) }), want: ({ questions }) => questions.map(([a, b]) => !a === !b), breaks: 'Adding the same number 100,000 times over, which also goes beyond 32 bits.', catches: ['both-sets', 'Adds a card each time it comes'] },
  ],
  random: (r, n = 0) => {
    if (n > 9) { const pool = r.ints(Math.ceil(n * 0.03), 1, 1000000000), list = () => r.list(n, () => r.pick(pool)); return { mine: list(), yours: list(), questions: r.list(n, () => [r.int(0, n), r.int(0, n)]) } }
    const kinds = r.int(2, 5), mine = r.ints(r.int(1, 6), 1, kinds), yours = r.ints(r.int(1, 6), 1, kinds)
    return { mine, yours, questions: r.list(r.int(1, 4), () => [r.int(0, mine.length), r.int(0, yours.length)]) }
  },

  approaches: [
    {
      id: 'both-sets',
      name: 'Collect both sets for each question',
      time: 'O(q · n)', space: 'O(n)',
      growth: false,
      cost: 'Each of the q questions puts up to n cards of each list into a set and throws both away again. For 1,000 cards and 1,000 questions these are up to 2 million steps.',
      idea: [
        'Do what the question says. Put the first `a` cards of mine into one set and the first `b` cards of yours into another. A set keeps each picture once and knows no order.',
        'The two are equal when they have the same size and every picture of one is in the other.',
      ],
      right: 'A set drops copies and order, which are just the two things that do not count. If both sets have the same size and none of my pictures is missing in yours, yours has no room for another one.',
      use: 'For a few questions, or to check the faster ways against.',
      views: { mine: { type: 'row', label: 'mine' }, yours: { type: 'row', label: 'yours' }, first: { type: 'set', label: 'my pictures' }, second: { type: 'set', label: 'your pictures' } },
      *steps({ mine, yours, questions }) {
        const same = []
        yield { at: 'begin', say: `${questions.length === 1 ? 'There is one question' : `There are ${questions.length} questions`}. Each one is worked out from nothing.`, vars: {}, mine: { cells: mine }, yours: { cells: yours }, first: { cells: [] }, second: { cells: [] } }
        for (const [a, b] of questions) {
          const first = [...new Set(mine.slice(0, a))], second = [...new Set(yours.slice(0, b))], odd = [...first.filter((x) => !second.includes(x)), ...second.filter((x) => !first.includes(x))]
          yield { at: 'collect', say: `Put my first ${cards(a)} into a set and your first ${cards(b)} into another one.`, vars: { a, b }, mine: { cells: mine, span: a ? { first: [0, a - 1] } : {}, tone: { now: range(0, a) } }, yours: { cells: yours, span: b ? { first: [0, b - 1] } : {}, tone: { now: range(0, b) } }, first: { cells: first }, second: { cells: second } }
          same.push(!odd.length)
          yield {
            at: 'compare', say: odd.length ? `${odd[0]} is only in ${first.includes(odd[0]) ? 'my' : 'your'} set. The answer is false.` : first.length ? 'Both sets hold the same pictures. The answer is true.' : 'Both sets are empty, and that is the same: true.', vars: { a, b, same: same.at(-1) },
            first: { cells: first, tone: odd.length ? { bad: first.filter((x) => odd.includes(x)) } : { good: first } }, second: { cells: second, tone: odd.length ? { bad: second.filter((x) => odd.includes(x)) } : { good: second } },
          }
        }
        return same
      },
      code: {
        python: `
def same_pictures(mine, yours, questions):
    answers = []                               #@ begin
    for a, b in questions:
        first = set(mine[:a])                  #@ collect
        second = set(yours[:b])                #@ collect
        answers.append(first == second)        #@ compare
    return answers
`,
        js: `
function samePictures(mine, yours, questions) {
  const answers = [];                          //@ begin
  for (const [a, b] of questions) {
    const first = new Set(), second = new Set();       //@ collect
    for (let i = 0; i < a; i++) first.add(mine[i]);    //@ collect
    for (let i = 0; i < b; i++) second.add(yours[i]);  //@ collect
    let same = first.size === second.size;     //@ compare
    for (const card of first) {                //@ compare
      if (!second.has(card)) same = false;     //@ compare
    }
    answers.push(same);                        //@ compare
  }
  return answers;
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] samePictures(int[] mine, int[] yours, int[][] questions) {
    boolean[] answers = new boolean[questions.length];   //@ begin
    for (int q = 0; q < questions.length; q++) {
      Set<Integer> first = new HashSet<>(), second = new HashSet<>();       //@ collect
      for (int i = 0; i < questions[q][0]; i++) first.add(mine[i]);         //@ collect
      for (int i = 0; i < questions[q][1]; i++) second.add(yours[i]);       //@ collect
      answers[q] = first.equals(second);                 //@ compare
    }
    return answers;
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<bool> samePictures(const vector<int>& mine, const vector<int>& yours,
                          const vector<vector<int>>& questions) {
  vector<bool> answers;                                  //@ begin
  for (const auto& question : questions) {
    unordered_set<int> first(mine.begin(), mine.begin() + question[0]);     //@ collect
    unordered_set<int> second(yours.begin(), yours.begin() + question[1]);  //@ collect
    answers.push_back(first == second);                  //@ compare
  }
  return answers;
}
`,
      },
    },
    {
      id: 'kinds-and-reach',
      name: 'Count the pictures and note how far you must go',
      time: 'O(n + q)', space: 'O(n)',
      growth: false,
      cost: 'One walk over each list with one lookup for every card, then two comparisons for each question. That is about 300,000 steps at the largest size.',
      idea: [
        'Two sets are equal when one lies inside the other and both have the same size. Both halves can be prepared.',
        'For each beginning of both lists write down how many different pictures it has.',
        'For mine, also note the `reach`: how many of your cards it takes until all of my pictures so far have come. That is the latest first place of any of them, and endless if you never got one of them.',
      ],
      right: 'My first `a` pictures are all among your first `b` cards exactly when the one that came last to you lies within them, so when the reach is at most `b`. If they are all there and you have no more pictures than I do, you cannot have another one.',
      use: 'The exact way, without any chance. It needs beginnings: for stretches that start anywhere there is no such reach.',
      views: { yours: { type: 'grid', label: 'yours, for each number of cards' }, mine: { type: 'grid', label: 'mine, for each number of cards' } },
      *steps({ mine, yours, questions }) {
        const first = new Map(), yourKinds = [0], myKinds = [0], reach = [0], same = [], seen = new Set(), show = (x) => (x === Infinity ? '∞' : x)
        const draw = (yt = {}, mt = {}) => ({ yours: listOf(yours, { pictures: yourKinds }, yt), mine: listOf(mine, { pictures: myKinds, reach: reach.map(show) }, mt) })
        yield { at: 'begin', say: 'With 0 cards there is no picture on either side.', vars: {}, ...draw({ now: [[1, 0]] }, { now: [[1, 0], [2, 0]] }) }
        for (const [i, card] of yours.entries()) {
          const fresh = !first.has(card)
          if (fresh) first.set(card, i + 1)
          yourKinds.push(first.size)
          yield { at: [...(fresh ? ['place'] : []), 'yours'], say: fresh ? `Your card ${i + 1} is ${card}, a new picture. It makes ${first.size}.` : `Your card ${i + 1} is ${card} again. That stays at ${first.size}.`, vars: {}, ...draw({ now: [[0, i + 1], [1, i + 1]] }) }
        }
        for (const [i, card] of mine.entries()) {
          const place = first.get(card) ?? Infinity
          seen.add(card)
          myKinds.push(seen.size)
          reach.push(Math.max(reach.at(-1), place))
          yield { at: 'mine', say: place === Infinity ? `My card ${i + 1} is ${card}. You never got it, so no number of your cards is enough from here on.` : `My card ${i + 1} is ${card}, which you first had with card ${place}. So all my pictures need ${reach.at(-1) === Infinity ? 'more than you have' : `your first ${cards(reach.at(-1))}`}.`, vars: { place: show(place) }, ...draw({ pair: place === Infinity ? [] : [[0, place]] }, { now: [[0, i + 1], [1, i + 1], [2, i + 1]] }) }
        }
        for (const [a, b] of questions) {
          const near = reach[a] <= b, equal = myKinds[a] === yourKinds[b]
          same.push(near && equal)
          yield { at: 'compare', say: !near ? `${a} against ${b}: my pictures ${reach[a] === Infinity ? 'never all come to you' : `need ${reach[a]} of your cards`}. False.` : equal ? `${a} against ${b}: ${reach[a]} of your cards are enough, and both have ${myKinds[a]}. True.` : `${a} against ${b}: all my pictures are there, but you have ${yourKinds[b]} and I have ${myKinds[a]}. False.`, vars: { a, b, same: same.at(-1) }, ...draw({ [near && equal ? 'good' : 'bad']: [[1, b]] }, { [near && equal ? 'good' : 'bad']: [[1, a], [2, a]] }) }
        }
        return same
      },
      code: {
        python: `
def same_pictures(mine, yours, questions):
    first, your_kinds = {}, [0]                        #@ begin
    seen, my_kinds, reach = set(), [0], [0]            #@ begin
    for i, card in enumerate(yours):
        if card not in first:
            first[card] = i + 1                        #@ place
        your_kinds.append(len(first))                  #@ yours
    for card in mine:
        seen.add(card)                                 #@ mine
        my_kinds.append(len(seen))                     #@ mine
        place = first.get(card, len(yours) + 1)        #@ mine
        reach.append(max(reach[-1], place))            #@ mine
    return [my_kinds[a] == your_kinds[b] and reach[a] <= b      #@ compare
            for a, b in questions]                     #@ compare
`,
        js: `
function samePictures(mine, yours, questions) {
  const first = new Map(), yourKinds = [0];            //@ begin
  const seen = new Set(), myKinds = [0], reach = [0];  //@ begin
  for (let i = 0; i < yours.length; i++) {
    if (!first.has(yours[i])) first.set(yours[i], i + 1);          //@ place
    yourKinds.push(first.size);                        //@ yours
  }
  for (let i = 0; i < mine.length; i++) {
    seen.add(mine[i]);                                 //@ mine
    myKinds.push(seen.size);                           //@ mine
    const place = first.get(mine[i]) ?? yours.length + 1;          //@ mine
    reach.push(Math.max(reach[i], place));             //@ mine
  }
  return questions.map(([a, b]) => myKinds[a] === yourKinds[b] && reach[a] <= b);  //@ compare
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] samePictures(int[] mine, int[] yours, int[][] questions) {
    Map<Integer, Integer> first = new HashMap<>();       //@ begin
    Set<Integer> seen = new HashSet<>();                 //@ begin
    int[] yourKinds = new int[yours.length + 1];         //@ begin
    int[] myKinds = new int[mine.length + 1], reach = new int[mine.length + 1];  //@ begin
    for (int i = 0; i < yours.length; i++) {
      if (!first.containsKey(yours[i])) first.put(yours[i], i + 1);              //@ place
      yourKinds[i + 1] = first.size();                   //@ yours
    }
    for (int i = 0; i < mine.length; i++) {
      seen.add(mine[i]);                                 //@ mine
      myKinds[i + 1] = seen.size();                      //@ mine
      int place = first.getOrDefault(mine[i], yours.length + 1);                 //@ mine
      reach[i + 1] = Math.max(reach[i], place);          //@ mine
    }
    boolean[] answers = new boolean[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int a = questions[q][0], b = questions[q][1];
      answers[q] = myKinds[a] == yourKinds[b] && reach[a] <= b;                  //@ compare
    }
    return answers;
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

vector<bool> samePictures(const vector<int>& mine, const vector<int>& yours,
                          const vector<vector<int>>& questions) {
  unordered_map<int, int> first;                       //@ begin
  unordered_set<int> seen;                             //@ begin
  vector<int> yourKinds = {0}, myKinds = {0}, reach = {0};         //@ begin
  for (int i = 0; i < (int)yours.size(); i++) {
    if (!first.count(yours[i])) first[yours[i]] = i + 1;           //@ place
    yourKinds.push_back(first.size());                 //@ yours
  }
  for (int card : mine) {
    seen.insert(card);                                 //@ mine
    myKinds.push_back(seen.size());                    //@ mine
    int place = first.count(card) ? first[card] : yours.size() + 1;            //@ mine
    reach.push_back(max(reach.back(), place));         //@ mine
  }
  vector<bool> answers;
  for (const auto& question : questions) {
    int a = question[0], b = question[1];
    answers.push_back(myKinds[a] == yourKinds[b] && reach[a] <= b);            //@ compare
  }
  return answers;
}
`,
      },
    },
    {
      id: 'random-sums',
      name: 'Give each picture a random number and add',
      time: 'O(n + q)', space: 'O(n)',
      growth: false,
      cost: 'One walk over each list, one lookup for every card, and a single comparison for each question. The map holds one number for each different picture.',
      idea: [
        'Roll one large random number for every picture, the same one for both lists. Walk along each list with a running total, and add the number of a picture only when it comes for the first time.',
        'The total then depends only on which pictures have come. Copies change nothing, and adding in another order gives the same sum. It is a fingerprint of the set.',
        'So a question is one comparison: the total after `a` cards against the total after `b` cards.',
      ],
      right: 'Equal sets always give equal totals. If the sets differ, some picture is on one side only. Whatever the other numbers are, exactly one value of its own number would make the totals equal, and it was rolled out of 2⁶⁴ values. In JavaScript, where sums are exact only up to 2⁵³, it is one out of 2³⁶, still less than one in 60 billion.',
      use: 'Whenever whole sets have to be compared again and again. It is also the base for stretches that begin anywhere and for values that change.',
      views: { number: { type: 'map', label: 'picture → its random number' }, mine: { type: 'grid', label: 'mine, for each number of cards' }, yours: { type: 'grid', label: 'yours, for each number of cards' } },
      *steps({ mine, yours, questions }) {
        const number = new Map(), totals = { mine: [0], yours: [0] }, same = []
        const draw = (marks = {}) => ({ number: { pairs: [...number], tone: marks.number ?? {} }, mine: listOf(mine, { total: totals.mine }, marks.mine), yours: listOf(yours, { total: totals.yours }, marks.yours) })
        yield { at: 'begin', say: 'Every picture will get a random number. Here they are small, in the code they have up to 64 bits.', vars: {}, ...draw() }
        for (const [name, list] of [['mine', mine], ['yours', yours]]) {
          const seen = new Set()
          for (const [i, card] of list.entries()) {
            const fresh = !seen.has(card), rolled = !number.has(card), before = totals[name].at(-1)
            seen.add(card)
            if (rolled) number.set(card, ROLLED[number.size])
            const total = before + (fresh ? number.get(card) : 0)
            totals[name].push(total)
            yield {
              at: [...(rolled ? ['roll'] : []), ...(fresh ? ['add'] : []), 'note'],
              say: !fresh ? `${card} has come before in this list, so the total stays ${total}.` : rolled ? `${card} is new and gets the number ${number.get(card)}. ${before ? `${before} + ${number.get(card)} = ${total}.` : `The total is ${total}.`}` : `${card} has its number already: ${number.get(card)}. ${before ? `${before} + ${number.get(card)} = ${total}.` : `Here the total begins with it.`}`,
              vars: { card, total }, ...draw({ number: { now: [card] }, [name]: { [fresh ? 'now' : 'kept']: [[0, i + 1], [1, i + 1]] } }),
            }
          }
        }
        for (const [a, b] of questions) {
          const x = totals.mine[a], y = totals.yours[b], tone = x === y ? 'good' : 'bad'
          same.push(x === y)
          yield { at: 'compare', say: `My first ${cards(a)} against your first ${b}: ${x} and ${y} are ${x === y ? 'equal, so the pictures are the same. True' : 'different, so the pictures are too. False'}.`, vars: { a, b, same: x === y }, ...draw({ mine: { [tone]: [...range(1, a + 1).map((i) => [0, i]), [1, a]] }, yours: { [tone]: [...range(1, b + 1).map((i) => [0, i]), [1, b]] } }) }
        }
        return same
      },
      code: {
        python: `
import random

def same_pictures(mine, yours, questions):
    number = {}                                        #@ begin

    def totals_of(cards):
        seen, total, totals = set(), 0, [0]
        for card in cards:
            if card not in seen:
                seen.add(card)
                if card not in number:
                    number[card] = random.getrandbits(64)      #@ roll
                total += number[card]                  #@ add
            totals.append(total)                       #@ note
        return totals

    first, second = totals_of(mine), totals_of(yours)
    return [first[a] == second[b] for a, b in questions]       #@ compare
`,
        js: `
function totalsOf(cards, number) {
  const seen = new Set(), totals = [0];
  let total = 0;
  for (const card of cards) {
    if (!seen.has(card)) {
      seen.add(card);
      if (!number.has(card)) {
        number.set(card, Math.floor(Math.random() * 2 ** 36));   //@ roll
      }
      total += number.get(card);                       //@ add
    }
    totals.push(total);                                //@ note
  }
  return totals;
}

function samePictures(mine, yours, questions) {
  const number = new Map();                            //@ begin
  const first = totalsOf(mine, number);
  const second = totalsOf(yours, number);
  return questions.map(([a, b]) => first[a] === second[b]);      //@ compare
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] totalsOf(int[] cards, Map<Integer, Long> number, SplittableRandom random) {
    Set<Integer> seen = new HashSet<>();
    long[] totals = new long[cards.length + 1];
    long total = 0;
    for (int i = 0; i < cards.length; i++) {
      if (seen.add(cards[i])) {
        if (!number.containsKey(cards[i])) {
          number.put(cards[i], random.nextLong());     //@ roll
        }
        total += number.get(cards[i]);                 //@ add
      }
      totals[i + 1] = total;                           //@ note
    }
    return totals;
  }

  static boolean[] samePictures(int[] mine, int[] yours, int[][] questions) {
    Map<Integer, Long> number = new HashMap<>();       //@ begin
    SplittableRandom random = new SplittableRandom();  //@ begin
    long[] first = totalsOf(mine, number, random);
    long[] second = totalsOf(yours, number, random);
    boolean[] answers = new boolean[questions.length];
    for (int q = 0; q < questions.length; q++) {
      answers[q] = first[questions[q][0]] == second[questions[q][1]];   //@ compare
    }
    return answers;
  }
}
`,
        cpp: `
#include <cstdint>
#include <random>
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

vector<uint64_t> totalsOf(const vector<int>& cards, unordered_map<int, uint64_t>& number,
                          mt19937_64& random) {
  unordered_set<int> seen;
  vector<uint64_t> totals = {0};
  uint64_t total = 0;
  for (int card : cards) {
    if (seen.insert(card).second) {
      if (!number.count(card)) {
        number[card] = random();                       //@ roll
      }
      total += number[card];                           //@ add
    }
    totals.push_back(total);                           //@ note
  }
  return totals;
}

vector<bool> samePictures(const vector<int>& mine, const vector<int>& yours,
                          const vector<vector<int>>& questions) {
  unordered_map<int, uint64_t> number;                 //@ begin
  mt19937_64 random(random_device{}());                //@ begin
  vector<uint64_t> first = totalsOf(mine, number, random);
  vector<uint64_t> second = totalsOf(yours, number, random);
  vector<bool> answers;
  for (const auto& question : questions) {
    answers.push_back(first[question[0]] == second[question[1]]);       //@ compare
  }
  return answers;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds a card each time it comes',
      js: `
function samePictures(mine, yours, questions) {
  const number = new Map();
  const totalsOf = (cards) => {
    const totals = [0];
    for (const card of cards) {
      if (!number.has(card)) number.set(card, Math.floor(Math.random() * 2 ** 36));
      totals.push(totals[totals.length - 1] + number.get(card));
    }
    return totals;
  };
  const first = totalsOf(mine), second = totalsOf(yours);
  return questions.map(([a, b]) => first[a] === second[b]);
}
`,
    },
    {
      name: 'Adds the card numbers themselves',
      js: `
function samePictures(mine, yours, questions) {
  const totalsOf = (cards) => {
    const seen = new Set(), totals = [0];
    for (const card of cards) {
      totals.push(totals[totals.length - 1] + (seen.has(card) ? 0 : card));
      seen.add(card);
    }
    return totals;
  };
  const first = totalsOf(mine), second = totalsOf(yours);
  return questions.map(([a, b]) => first[a] === second[b]);
}
`,
    },
    {
      name: 'Compares number, sum and squares',
      why: 'Two sets that agree in all three are rare. One has to look for them, and a few cards by chance never do it.',
      js: `
function samePictures(mine, yours, questions) {
  const marksOf = (cards) => {
    const seen = new Set(), marks = ['0 0 0'];
    let sum = 0, squares = 0;
    for (const card of cards) {
      if (!seen.has(card)) {
        seen.add(card);
        sum += card;
        squares += card * card;
      }
      marks.push(seen.size + ' ' + sum + ' ' + squares);
    }
    return marks;
  };
  const first = marksOf(mine), second = marksOf(yours);
  return questions.map(([a, b]) => first[a] === second[b]);
}
`,
    },
    {
      name: 'Compares only how many pictures there are',
      js: `
function samePictures(mine, yours, questions) {
  const kindsOf = (cards) => {
    const seen = new Set(), kinds = [0];
    for (const card of cards) kinds.push(seen.add(card).size);
    return kinds;
  };
  const first = kindsOf(mine), second = kindsOf(yours);
  return questions.map(([a, b]) => first[a] === second[b]);
}
`,
    },
    {
      name: 'Compares place by place',
      js: `
function samePictures(mine, yours, questions) {
  let agree = 0;
  while (agree < mine.length && mine[agree] === yours[agree]) agree++;
  return questions.map(([a, b]) => a === b && a <= agree);
}
`,
    },
    {
      name: 'Asks only whether mine are among yours',
      js: `
function samePictures(mine, yours, questions) {
  const first = new Map(), reach = [0];
  yours.forEach((card, i) => { if (!first.has(card)) first.set(card, i + 1); });
  for (const card of mine) reach.push(Math.max(reach[reach.length - 1], first.get(card) ?? Infinity));
  return questions.map(([a, b]) => reach[a] <= b);
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding copies', text: 'A total that grows with every card compares how often each picture is there. The task asks only whether it is there. So a picture adds its number once in each list, at its first card.', wrong: 'Adds a card each time it comes', shows: { mine: [4, 4], yours: [4], questions: [[2, 1]] } },
    { title: 'Taking the card numbers as they are', text: 'Small whole numbers meet in their sums all the time. Random numbers do not, because nobody, not even the input, knows them before.', wrong: 'Adds the card numbers themselves', shows: { mine: [1, 4], yours: [3, 2], questions: [[2, 2]] } },
    { title: 'Patching the sum with squares', text: 'Number, sum and squares together look safe, but 1, 5, 6 and 2, 3, 7 agree in all three. Any fixed formula has such pairs, and a test can be built from them.', wrong: 'Compares number, sum and squares', shows: { mine: [1, 5, 6], yours: [2, 3, 7], questions: [[3, 3]] } },
    { title: 'Checking one direction only', text: 'That all my pictures are among yours does not make them the same. You may have more. Compare the number of pictures as well.', wrong: 'Asks only whether mine are among yours', shows: { mine: [3], yours: [3, 8], questions: [[1, 2]] } },
  ],
  questions: [
    { q: 'Can the random numbers give a wrong answer?', a: 'Only if two different sets happen to have the same total. With 64 bits that is one chance in 18 quintillion for each question, so 100,000 questions stay far below one in a trillion. A cable or a memory chip fails more often.' },
    { q: 'Why not a fixed formula instead of random numbers?', a: 'For every fixed formula there are sets that it mixes up, and somebody who knows it can write a test with them. Numbers that are rolled when the program starts cannot be known by any test.' },
    { q: 'Would XOR work in place of the sum?', a: 'Yes, here it would, because each picture enters a total only once. When the copies count too, XOR is the wrong choice: two equal numbers cancel out.' },
    { q: 'Is there a way without chance?', a: 'Yes, the one with the reach. It works because both sides are beginnings: once a picture is in, it stays in. For stretches in the middle of a list there is nothing as short, and the random numbers pay off.' },
  ],
  related: ['values-in-both-lists', 'same-letters-in-another-order', 'sum-of-a-range-many-questions'],
}
