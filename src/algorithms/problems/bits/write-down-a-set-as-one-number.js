const worth = (card) => 2 ** card
// The cards of a collection, each once, from the highest down
const cardsOf = (cards) => [...new Set(cards)].sort((a, b) => b - a)
const codeOf = (cards) => cardsOf(cards).reduce((sum, card) => sum + worth(card), 0)
const common = (a, b) => cardsOf(a).filter((card) => b.includes(card))
const missing = (a, b) => cardsOf(a).filter((card) => !b.includes(card))
const sum = (cards) => (cards.length > 7 ? `${cards.length} ones, in all ${codeOf(cards)}` : cards.length > 1 ? `${cards.map(worth).join(' + ')} = ${codeOf(cards)}` : `${codeOf(cards)}`)
const list = (cards) => (cards.length > 7 ? `${cards.length} cards` : cards.length > 1 ? `the cards ${cards.slice(0, -1).join(', ')} and ${cards.at(-1)}` : `card ${cards[0]}`)
// The columns of the drawing: 7 to 0, or only the cards that occur when there are high ones
function columnsOf(collections) {
  const used = cardsOf(collections.flat()), top = Math.max(7, ...used)
  return top < 10 ? Array.from({ length: top + 1 }, (_, c) => top - c) : used
}

export default {
  rank: 27002,
  title: 'Write down a set as one number',
  known: ['Bitmask'],
  also: ['bitset', 'set intersection with bits', 'set difference with bits', 'subset test with bits', 'is one set inside another'],
  level: 'easy',
  sections: ['hashing'],
  parts: { bits: 'bitmasks', hashing: 'random-fingerprints' },
  tags: ['bitmask', 'bit tricks'],
  topics: [],
  about: 'Which picture cards do two children both have, and has one of them everything the other has? One number for each collection is enough.',

  task: [
    'A series of picture cards has the numbers 0 to 51. Each child has written down its collection, in any order. A card that it has twice stands in the list twice.',
    'A collection becomes one number: card 0 counts 1, card 1 counts 2, card 2 counts 4, and so on, always twice as much. Every card the child has counts once, however often it is there.',
    'Each entry `[first, second]` of `questions` names two children, counted from 0. Return three numbers for it: the cards that both have, the cards that only the first one has, each written as one number, and a 1 if the second child has every card of the first one, otherwise 0.',
  ],
  call: {
    name: 'compareCards',
    takes: {
      collections: { type: 'int[][]', label: 'Cards of each child', min: 0, max: 51, least: 1, upTo: 10000, most: 4 },
      questions: { type: 'int[][]', label: 'Questions [first, second]', min: 0, max: 9999, least: 1, upTo: 50000, most: 4, width: 2 },
    },
    gives: 'long[][]',
    valid: ({ collections, questions }) => {
      if (collections.some((cards) => cards.length > 60)) return 'A child has at most 60 cards.'
      if (questions.some((q) => q.length !== 2)) return 'A question names two children.'
      if (questions.some((q) => q.some((child) => child >= collections.length))) return `The children have the numbers 0 to ${collections.length - 1}.`
    },
  },
  examples: [
    { in: { collections: [[5, 0, 3, 5], [3, 6, 0], [0, 3]], questions: [[0, 1], [2, 1], [1, 2]] }, out: [[9, 32, 0], [9, 0, 1], [9, 64, 0]], why: 'Child 0 and child 1 both have the cards 0 and 3: 1 + 8 = 9. Only child 0 has card 5, which counts 32. Child 2 has nothing that child 1 does not have, so its third number is 1. The other way round it is not true, because of card 6.' },
    { in: { collections: [[], [7, 2]], questions: [[0, 1], [1, 0], [1, 1]] }, out: [[0, 0, 1], [0, 132, 0], [132, 0, 1]], why: 'Child 0 has no card, and so there is none that the other one is missing. And each child has all cards that it has itself.' },
  ],
  limits: [
    { is: '1 to 10,000 children', so: 'With 60 cards each that is 600,000 entries to read, once.' },
    { is: 'Each child has written down 0 to 60 cards', met: ({ collections }) => collections.some((cards) => cards.length === 60), so: 'There are only 52 different ones, so a list of 60 always names some twice.' },
    { is: 'Cards from 0 to 51', so: 'Card 51 counts 2⁵¹, which is far beyond 32 bits. In Java and C++ take a 64-bit type, in JavaScript `BigInt`.' },
    { is: '1 to 50,000 questions', so: 'Comparing 52 places for each of them is about 2.6 million steps. With one number for each child it is a handful.' },
  ],
  hints: [
    'Write the number of child 0 in base two and number the places from the right. What do the ones tell you?',
    'Put the numbers of two children one below the other. Which operation leaves a one only where both have one?',
    'For the cards that only the first child has, the second row needs a zero: turn all its places over first. And when is nothing left over?',
  ],
  asks: {
    views: { table: { type: 'grid', label: 'who has which card' } },
    *steps({ collections }) {
      const cols = columnsOf(collections), rows = collections.map((cards) => cols.map((card) => (cards.includes(card) ? 1 : 0)))
      const draw = (say, tone = {}) => ({ say, table: { rows, top: cols, left: collections.map((_, k) => `child ${k}`), tone } }), at = (k, ...cards) => cards.map((card) => [k, cols.indexOf(card)])
      yield draw('Three children. At the top stand the numbers of the cards, and a 1 means that the child has this card.')
      yield draw('Child 0 has written down card 5 twice. It counts once: 32 + 8 + 1 = 41.', { now: at(0, 5, 3, 0) })
      yield draw('Question [0, 1]: both have the cards 3 and 0. The first number is 8 + 1 = 9.', { good: [...at(0, 3, 0), ...at(1, 3, 0)] })
      yield draw('Only child 0 has card 5, so the second number is 32. Card 6 belongs to child 1 alone and is not asked for.', { good: at(0, 5), bad: at(1, 6) })
      yield draw('Card 5 is missing in the second collection, so the third number is 0. The answer is [9, 32, 0].', { now: at(0, 5), bad: at(1, 5) })
      yield draw('Question [2, 1]: child 1 has both cards of child 2, and nothing is left over. The answer is [9, 0, 1].', { good: [...at(2, 3, 0), ...at(1, 3, 0)] })
    },
  },
  hidden: [
    { name: 'A child and itself', in: { collections: [[4]], questions: [[0, 0]] }, breaks: 'Expecting that the second child has to have more. It is enough that no card is missing.' },
    { name: 'The same card three times', in: { collections: [[2, 2, 2], [2], [1, 1]], questions: [[0, 1], [2, 0], [0, 2]] }, breaks: 'Adding for every entry. Card 2 three times makes 12, and that is the number for the cards 2 and 3.', catches: ['Adds a card each time it is written down'] },
    { name: 'Nothing in common', in: { collections: [[1, 2], [4, 0]], questions: [[0, 1], [1, 0]] }, breaks: 'XOR for the cards that only the first child has. It also keeps those that only the second one has.', catches: ['Takes XOR for what only the first has'] },
    { name: 'No cards at all', in: { collections: [[], [3], []], questions: [[0, 1], [0, 2], [1, 0]] }, breaks: 'Answering 0 because there is nothing in common. Where no card is, none can be missing.', catches: ['Says no when nothing is in common'] },
    { name: 'Everything and a little more', in: { collections: [[6, 1, 4], [4, 1]], questions: [[1, 0], [0, 1]] }, breaks: 'Asking the wrong way round. Child 0 has all cards of child 1, and not the other way.', catches: ['Asks whether the second is in the first', 'Compares before it takes the AND'] },
    { name: 'Card 32 is not card 0', in: { collections: [[32], [0], [33, 1], [31], [51, 19]], questions: [[0, 1], [1, 2], [2, 1], [3, 3], [4, 0]] }, breaks: 'Moving a one by 32 places in 32 bits. It comes in again on the right and looks like card 0.', catches: ['Works with 32 bits only'] },
    { name: 'All 52 cards', in: { collections: [Array.from({ length: 52 }, (_, k) => k), Array.from({ length: 51 }, (_, k) => k), [51], [], [50, 51]], questions: [[0, 1], [1, 0], [0, 0], [4, 0], [3, 2]] }, breaks: 'Any loss at the upper end. The first two children differ only in card 51.', catches: ['Works with 32 bits only'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Numbers that are right for a few cards only. Here the children have up to 60, so there are many doubles and many high cards.', catches: ['Adds a card each time it is written down', 'Takes XOR for what only the first has', 'Works with 32 bits only'] },
    { name: 'Largest size, everybody has nearly all', size: 50000, make: (r, n) => {
      const many = Math.max(1, Math.floor(n / 5)), all = Array.from({ length: 52 }, (_, k) => k)
      const collections = r.list(many, (k) => { const gone = k % 3 ? r.int(0, 51) : -1; return r.shuffle([...all, ...r.ints(8, 0, 51)]).map((card) => (card === gone ? (gone + 1) % 52 : card)) })
      return { collections, questions: r.list(n, () => [r.int(0, many - 1), r.int(0, many - 1)]) }
    }, breaks: 'Searching in the written lists again for each question. And most answers hang on a single missing card.', catches: ['Adds a card each time it is written down', 'Compares before it takes the AND'] },
  ],
  random: (r, n) => {
    const many = n ? Math.max(1, Math.floor(n / 5)) : r.int(1, 4), top = n ? 51 : r.int(2, 7)
    const collections = r.list(many, () => r.ints(r.int(0, n ? 60 : 4), 0, top))
    return { collections, questions: r.list(n || r.int(1, 4), () => [r.int(0, many - 1), r.int(0, many - 1)]) }
  },

  approaches: [
    {
      id: 'card-by-card',
      name: 'Tick off the cards and compare one by one',
      time: 'O(n + q)', space: 'O(n + q)', growth: false,
      cost: 'n is the number of children and q the number of questions. Each child gets 52 boxes, and each question looks at 52 places in two rows: about 2.6 million looks for 50,000 questions.',
      idea: [
        'Draw a table with one row for each child and one box for each card. Tick the boxes of the cards that are written down. A second tick in the same box changes nothing, so doubles take care of themselves.',
        'For a question go through the 52 cards. Where the first child has a tick, look into the row of the second one. With a tick there the card belongs to both, without one it belongs only to the first. If nothing ends up with only the first, the last number is 1.',
      ],
      right: 'Every card is looked at exactly once for each question, and it falls into one of three groups: both have it, only the first has it, or the first does not have it. The first two are what is asked for. And the second child has everything of the first exactly when the middle group is empty.',
      use: 'When you want to see the single cards anyway, or when there are far too many kinds for one number.',
      views: { table: { type: 'grid', label: 'a tick for each card' } },
      *steps({ collections, questions }) {
        const cols = columnsOf(collections), rows = collections.map((cards) => cols.map((card) => (cards.includes(card) ? '✓' : ''))), answers = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, table: { rows, top: cols, left: collections.map((_, k) => `child ${k}`), tone } }), at = (k, cards) => cards.map((card) => [k, cols.indexOf(card)])
        yield draw('tick', 'One row for each child, one box for each card. A card that is written down twice still gets one tick.')
        for (const [first, second] of questions) {
          const mine = collections[first], yours = collections[second], share = common(mine, yours), rest = missing(mine, yours)
          const both = codeOf(share), only = codeOf(rest), inside = rest.length ? 0 : 1
          yield draw(['mine', ...(share.length ? ['both'] : []), ...(rest.length ? ['only'] : [])], `[${first}, ${second}]: ${!share.length && !rest.length ? `child ${first} has no card, so both numbers are 0` : `${share.length ? `both have ${list(share)}: ${sum(share)}` : 'they share nothing'}. ${rest.length ? `Only child ${first} has ${list(rest)}: ${sum(rest)}` : 'Nothing is left over'}`}.`, { good: [...at(first, share), ...at(second, share)], now: at(first, rest) }, { first, second, both, only })
          answers.push([both, only, inside])
          yield draw('inside', inside ? `No card of child ${first} is missing ${first === second ? 'in its own collection' : `at child ${second}`}. The third number is 1.` : `Child ${second} is missing ${rest.length === 1 ? 'a card' : `${rest.length} cards`} of child ${first}. The third number is 0.`, inside ? { good: at(first, share) } : { now: at(first, rest), bad: first === second ? [] : at(second, rest) }, { first, second, both, only })
        }
        yield draw('end', `Every question has its three numbers.`)
        return answers
      },
      code: {
        python: `
def compare_cards(collections, questions):
    has = []
    for cards in collections:
        ticks = [False] * 52
        for card in cards:
            ticks[card] = True              #@ tick
        has.append(ticks)                   #@ tick
    answers = []
    for first, second in questions:
        mine, yours = has[first], has[second]
        both, only, worth = 0, 0, 1
        for card in range(52):
            if mine[card]:                  #@ mine
                if yours[card]:
                    both += worth           #@ both
                else:
                    only += worth           #@ only
            worth *= 2
        answers.append([both, only, 1 if only == 0 else 0])  #@ inside
    return answers                          #@ end
`,
        js: `
function compareCards(collections, questions) {
  const has = collections.map((cards) => {
    const ticks = new Array(52).fill(false);
    for (const card of cards) ticks[card] = true;   //@ tick
    return ticks;                           //@ tick
  });
  const answers = [];
  for (const [first, second] of questions) {
    const mine = has[first], yours = has[second];
    let both = 0, only = 0, worth = 1;
    for (let card = 0; card < 52; card++) {
      if (mine[card]) {                     //@ mine
        if (yours[card]) both += worth;     //@ both
        else only += worth;                 //@ only
      }
      worth *= 2;
    }
    answers.push([both, only, only === 0 ? 1 : 0]);   //@ inside
  }
  return answers;                           //@ end
}
`,
        java: `
class Solution {
  static long[][] compareCards(int[][] collections, int[][] questions) {
    boolean[][] has = new boolean[collections.length][52];
    for (int child = 0; child < collections.length; child++) {
      for (int card : collections[child]) has[child][card] = true;   //@ tick
    }
    long[][] answers = new long[questions.length][];
    for (int i = 0; i < questions.length; i++) {
      boolean[] mine = has[questions[i][0]], yours = has[questions[i][1]];
      long both = 0, only = 0, worth = 1;
      for (int card = 0; card < 52; card++) {
        if (mine[card]) {                   //@ mine
          if (yours[card]) both += worth;   //@ both
          else only += worth;               //@ only
        }
        worth *= 2;
      }
      answers[i] = new long[] {both, only, only == 0 ? 1 : 0};   //@ inside
    }
    return answers;                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<long long>> compareCards(const vector<vector<int>>& collections,
                                       const vector<vector<int>>& questions) {
  vector<vector<char>> has;
  for (const auto& cards : collections) {
    vector<char> ticks(52, 0);
    for (int card : cards) ticks[card] = 1;   //@ tick
    has.push_back(ticks);                   //@ tick
  }
  vector<vector<long long>> answers;
  for (const auto& question : questions) {
    const auto& mine = has[question[0]];
    const auto& yours = has[question[1]];
    long long both = 0, only = 0, worth = 1;
    for (int card = 0; card < 52; card++) {
      if (mine[card]) {                     //@ mine
        if (yours[card]) both += worth;     //@ both
        else only += worth;                 //@ only
      }
      worth *= 2;
    }
    answers.push_back({both, only, only == 0 ? 1 : 0});   //@ inside
  }
  return answers;                           //@ end
}
`,
      },
    },
    {
      id: 'one-number-each',
      name: 'One number for each child, then AND',
      time: 'O(n + q)', space: 'O(n + q)', growth: false,
      cost: 'Writing down the collections costs one step for each entry, at most 600,000. After that a question needs one AND, one AND with an opposite, and a comparison, no matter how many cards the two children have.',
      idea: [
        'The ticks of a row are ones and zeros already. Read them as a number in base two, and the whole row fits into a single value. Joining a card with OR sets its place, and doing it twice changes nothing.',
        'Now the processor compares all 52 places in one go. AND leaves a one where both have one. AND with the opposite of the second number leaves a one where the first has the card and the second does not.',
        'And if AND gives back the first number unchanged, the second child has everything.',
      ],
      right: 'AND works on every place separately, and a place stays 1 only if it is 1 above and below. That is the same as “both have this card”. The opposite has a 1 exactly where the card is missing, so the second AND means “the first has it and the other one not”. AND can only take ones away from the first number. If none was taken, each of its cards is in the second collection too.',
      use: 'For sets over a small, fixed range of things, up to 63 of them in one 64-bit number. It is the quickest and smallest way to keep them.',
      views: { table: { type: 'grid', label: 'collections as numbers' }, pair: { type: 'grid', label: 'one question' } },
      *steps({ collections, questions }) {
        const cols = columnsOf(collections), bits = (cards) => cols.map((card) => (cards.includes(card) ? 1 : 0)), codes = collections.map(codeOf), blank = cols.map(() => ''), answers = []
        const ones = (r, cards) => cards.map((card) => [r, cols.indexOf(card)])
        const table = (many, tone = {}) => ({ rows: collections.map((cards, k) => (k < many ? bits(cards) : blank)), top: cols, left: collections.map((_, k) => (k < many ? `${codes[k]}` : '')), tone })
        const empty = { rows: [blank, blank, blank], top: cols, left: ['first', 'second', ''] }
        for (const [k, cards] of collections.entries()) {
          const once = cardsOf(cards), twice = once.length < cards.length
          yield { at: cards.length ? 'code' : 'keep', say: !cards.length ? `Child ${k} has no card. Its number is 0.` : `Child ${k} wrote ${cards.length > 7 ? `${cards.length} cards` : cards.join(', ')}. ${twice ? 'OR sets a place only once: ' : 'As a number: '}${sum(once)}.`, vars: { code: codes[k] }, table: table(k + 1, { now: ones(k, once) }), pair: empty }
        }
        for (const [first, second] of questions) {
          const mine = collections[first], yours = collections[second], a = codes[first], b = codes[second], share = common(mine, yours), rest = missing(mine, yours), both = codeOf(share), only = codeOf(rest)
          const pair = (third, sign, tone, turned) => ({ rows: [bits(mine), turned ? bits(yours).map((x) => 1 - x) : bits(yours), third ? bits(third) : blank], top: cols, left: [`${a}`, turned ? `not ${b}` : `${b}`, sign], tone })
          const base = table(collections.length, {})
          yield { at: 'both', say: `[${first}, ${second}]: ${a} AND ${b} leaves a one where both have one. That is ${both}.`, vars: { a, b, both }, table: base, pair: pair(share, 'both', { good: ones(2, share), pair: [...ones(0, share), ...ones(1, share)] }) }
          yield { at: 'only', say: rest.length ? `Turn ${b} over and take AND again: what child ${second} does not have stays. That is ${only}.` : `Turn ${b} over and take AND again: nothing of child ${first} is left, so 0.`, vars: { a, b, both, only }, table: base, pair: pair(rest, 'only', { now: ones(2, rest), pair: [...ones(0, rest), ...ones(1, rest)] }, true) }
          answers.push([both, only, both === a ? 1 : 0])
          yield { at: 'inside', say: both === a ? `The AND gave ${both}, the whole number of child ${first}. So no card is missing, and the last number is 1.` : `The AND gave ${both} and not ${a}. So child ${second} does not have everything, and the last number is 0.`, vars: { a, b, both, only }, table: base, pair: pair(share, 'both', both === a ? { good: [...ones(0, share), ...ones(2, share)] } : { good: ones(2, share), bad: ones(0, rest) }) }
        }
        yield { at: 'end', say: 'All questions are answered, and no single card was looked at again.', vars: {}, table: table(collections.length), pair: empty }
        return answers
      },
      code: {
        python: `
def compare_cards(collections, questions):
    codes = []
    for cards in collections:
        code = 0
        for card in cards:
            code |= 1 << card               #@ code
        codes.append(code)                  #@ code keep
    answers = []
    for first, second in questions:
        a, b = codes[first], codes[second]
        both = a & b                        #@ both
        only = a & ~b                       #@ only
        answers.append([both, only, 1 if both == a else 0])  #@ inside
    return answers                          #@ end
`,
        js: `
function compareCards(collections, questions) {
  const codes = collections.map((cards) => {
    let code = 0n;
    for (const card of cards) code |= 1n << BigInt(card);   //@ code
    return code;                            //@ code keep
  });
  const answers = [];
  for (const [first, second] of questions) {
    const a = codes[first], b = codes[second];
    const both = a & b;                     //@ both
    const only = a & ~b;                    //@ only
    answers.push([Number(both), Number(only), both === a ? 1 : 0]);   //@ inside
  }
  return answers;                           //@ end
}
`,
        java: `
class Solution {
  static long[][] compareCards(int[][] collections, int[][] questions) {
    long[] codes = new long[collections.length];
    for (int child = 0; child < codes.length; child++) {
      long code = 0;
      for (int card : collections[child]) code |= 1L << card;   //@ code
      codes[child] = code;                  //@ code keep
    }
    long[][] answers = new long[questions.length][];
    for (int i = 0; i < questions.length; i++) {
      long a = codes[questions[i][0]], b = codes[questions[i][1]];
      long both = a & b;                    //@ both
      long only = a & ~b;                   //@ only
      answers[i] = new long[] {both, only, both == a ? 1 : 0};   //@ inside
    }
    return answers;                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<long long>> compareCards(const vector<vector<int>>& collections,
                                       const vector<vector<int>>& questions) {
  vector<long long> codes;
  for (const auto& cards : collections) {
    long long code = 0;
    for (int card : cards) code |= 1LL << card;   //@ code
    codes.push_back(code);                  //@ code keep
  }
  vector<vector<long long>> answers;
  for (const auto& question : questions) {
    long long a = codes[question[0]], b = codes[question[1]];
    long long both = a & b;                 //@ both
    long long only = a & ~b;                //@ only
    answers.push_back({both, only, both == a ? 1 : 0});   //@ inside
  }
  return answers;                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes XOR for what only the first has',
      js: `
function compareCards(collections, questions) {
  const codes = collections.map((cards) => cards.reduce((code, card) => code | (1n << BigInt(card)), 0n));
  return questions.map(([first, second]) => {
    const a = codes[first], b = codes[second];
    return [Number(a & b), Number(a ^ b), (a & b) === a ? 1 : 0];
  });
}
`,
    },
    {
      name: 'Adds a card each time it is written down',
      js: `
function compareCards(collections, questions) {
  const codes = collections.map((cards) => cards.reduce((code, card) => code + (1n << BigInt(card)), 0n));
  return questions.map(([first, second]) => {
    const a = codes[first], b = codes[second];
    return [Number(a & b), Number(a & ~b), (a & b) === a ? 1 : 0];
  });
}
`,
    },
    {
      name: 'Works with 32 bits only',
      js: `
function compareCards(collections, questions) {
  const codes = collections.map((cards) => cards.reduce((code, card) => code | (1 << card), 0));
  return questions.map(([first, second]) => {
    const a = codes[first], b = codes[second];
    return [(a & b) >>> 0, (a & ~b) >>> 0, (a & b) === a ? 1 : 0];
  });
}
`,
    },
    {
      name: 'Asks whether the second is in the first',
      js: `
function compareCards(collections, questions) {
  const codes = collections.map((cards) => cards.reduce((code, card) => code | (1n << BigInt(card)), 0n));
  return questions.map(([first, second]) => {
    const a = codes[first], b = codes[second];
    return [Number(a & b), Number(a & ~b), (a & b) === b ? 1 : 0];
  });
}
`,
    },
    {
      name: 'Compares before it takes the AND',
      js: `
function compareCards(collections, questions) {
  const codes = collections.map((cards) => cards.reduce((code, card) => code | (1n << BigInt(card)), 0n));
  return questions.map(([first, second]) => {
    const a = codes[first], b = codes[second], same = b === a ? 1n : 0n;
    return [Number(a & b), Number(a & ~b), (a & same) !== 0n ? 1 : 0];
  });
}
`,
    },
    {
      name: 'Says no when nothing is in common',
      js: `
function compareCards(collections, questions) {
  const codes = collections.map((cards) => cards.reduce((code, card) => code | (1n << BigInt(card)), 0n));
  return questions.map(([first, second]) => {
    const a = codes[first], b = codes[second];
    return [Number(a & b), Number(a & ~b), (a & b) !== 0n && (a & b) === a ? 1 : 0];
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'XOR for “only the first”', text: 'XOR leaves the cards that exactly one of the two has, no matter which one. If you want those of the first child alone, turn the second number over and use AND.', wrong: 'Takes XOR for what only the first has', shows: { collections: [[1, 2], [1, 4]], questions: [[0, 1]] } },
    { title: 'Plus instead of OR', text: 'A card that is written down twice is added twice, and 4 + 4 is the worth of the next card. OR sets a place to 1, however often you ask for it.', wrong: 'Adds a card each time it is written down', shows: { collections: [[2, 2], [3]], questions: [[0, 1]] } },
    { title: 'A one that runs in a circle', text: 'In 32 bits, `1 << 32` is 1 again in JavaScript and Java, and in C++ anything may happen. So card 32 turns into card 0. Write `1n`, `1L` or `1LL`, so that the one has enough room to move.', wrong: 'Works with 32 bits only', shows: { collections: [[32], [0]], questions: [[0, 1]] } },
    { title: 'Brackets that are missing', text: '`a & b == a` first compares b with a and then takes the AND with true or false, in JavaScript, Java and C++ alike. Java refuses to compile it, the others calculate something else. Write `(a & b) == a`. In Python it works without brackets.', wrong: 'Compares before it takes the AND', shows: { collections: [[3], [3, 1]], questions: [[0, 1]] } },
  ],
  questions: [
    { q: 'How do I find out how many cards both have?', a: 'Count the ones of the AND. Every language has something for it: `bin(x).count("1")` in Python, `Long.bitCount` in Java, `__builtin_popcountll` in C++.' },
    { q: 'What is the union of two sets as numbers?', a: 'OR. It leaves a one wherever at least one of the two has one. With AND, OR, XOR and the opposite you have all usual operations on sets.' },
    { q: 'Is the empty set inside every other set?', a: 'Yes. “Inside” means that nothing is missing, and from an empty collection nothing can be missing. The formula says the same: 0 AND b is 0, the number of the first child again.' },
    { q: 'And if there are thousands of different cards?', a: 'Then take several numbers for each child, 64 cards in each, and go through them block by block. That is still up to 64 times quicker than card by card. Many languages have it ready under the name bitset.' },
  ],
  related: ['switch-one-lamp-of-a-number', 'values-in-both-lists', 'all-patterns-inside-a-pattern', 'two-words-without-common-letters'],
}
